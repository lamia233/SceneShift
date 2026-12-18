import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AppView,
  BackendHealth,
  ChatMessage,
  DetectedObject,
  ExplorerPanel,
  SceneAnalysis,
  StoryResult,
  StoryStyle,
} from './types/scene';
import {
  DEMO_IMAGE_URL,
  DEMO_SCENE_ANALYSIS,
  DEMO_STORIES,
  getDemoObjectReply,
  getDemoSceneReply,
} from './data/demoScene';
import {
  analyzePhotograph,
  fetchHealth,
  requestStory,
  sendObjectChat,
  sendSceneChat,
} from './services/api';
import { fileToDataUrl } from './utils/fileValidation';
import { Navbar } from './components/UI/Navbar';
import { SettingsModal } from './components/UI/SettingsModal';
import { LandingPage } from './components/Landing/LandingPage';
import { UploadWorkspace } from './components/Upload/UploadWorkspace';
import { AnalysisStage, AnalyzingScreen } from './components/Upload/AnalyzingScreen';
import { SceneViewer } from './components/SceneViewer/SceneViewer';
import { ObjectPanel } from './components/ObjectPanel/ObjectPanel';
import { SceneChatPanel } from './components/Chat/SceneChatPanel';
import { StoryPanel } from './components/Story/StoryPanel';

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_HEALTH: BackendHealth = {
  status: 'offline',
  ai_configured: false,
  provider: 'openai',
  model: 'offline',
  max_image_size_mb: 10,
};

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [health, setHealth] = useState<BackendHealth>(DEFAULT_HEALTH);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [analysisStage, setAnalysisStage] = useState<AnalysisStage>('uploading');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<SceneAnalysis | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ExplorerPanel>('none');

  const [objectChats, setObjectChats] = useState<Record<string, ChatMessage[]>>({});
  const [sceneMessages, setSceneMessages] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState(false);

  const [storyStyle, setStoryStyle] = useState<StoryStyle>('adventure');
  const [storiesByStyle, setStoriesByStyle] = useState<Partial<Record<StoryStyle, StoryResult>>>({});
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);

  const refreshHealth = useCallback(async () => {
    const status = await fetchHealth();
    setHealth(status);
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const resetSessionState = () => {
    setObjectChats({});
    setSceneMessages([]);
    setStoriesByStyle({});
    setSelectedObjectId(null);
    setActivePanel('none');
  };

  const openDemo = (initialObjectId?: string) => {
    setUploadError(null);
    resetSessionState();
    setCurrentFile(null);
    setImageUrl(DEMO_IMAGE_URL);
    setImageDataUrl(null);
    setAnalysis(DEMO_SCENE_ANALYSIS);
    setView('explorer');
    if (initialObjectId) {
      setSelectedObjectId(initialObjectId);
      setActivePanel('object');
    }
  };

  const isAnalyzingRef = useRef(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const runLiveAnalysis = async (file: File, previewUrl: string) => {
    if (isAnalyzingRef.current) return;
    isAnalyzingRef.current = true;
    setIsAnalyzing(true);
    setUploadError(null);
    resetSessionState();
    setCurrentFile(file);
    setImageUrl(previewUrl);
    setAnalysisStage('uploading');
    setView('analyzing');

    let retryHintTimer: number | undefined;

    try {
      const compactDataUrl = await fileToDataUrl(file);
      setImageDataUrl(compactDataUrl);
      setAnalysisStage('analyzing');

      retryHintTimer = window.setTimeout(() => {
        setAnalysisStage((prev) => (prev === 'analyzing' ? 'retrying' : prev));
      }, 15000);

      const result = await analyzePhotograph(file);
      setAnalysisStage('hydrating');
      setAnalysis(result);
      setView('explorer');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong while analyzing your photograph.';
      setUploadError(message);
      setView('upload');
    } finally {
      if (retryHintTimer !== undefined) {
        window.clearTimeout(retryHintTimer);
      }
      isAnalyzingRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const analyzeDemoSampleLive = async () => {
    try {
      const res = await fetch(DEMO_IMAGE_URL);
      const blob = await res.blob();
      const file = new File([blob], 'cafe-scene.jpg', { type: 'image/jpeg' });
      await runLiveAnalysis(file, DEMO_IMAGE_URL);
    } catch {
      setUploadError('Could not load the sample photograph for live analysis.');
      setView('upload');
    }
  };

  const handleSelectObject = (obj: DetectedObject) => {
    setSelectedObjectId(obj.id);
    setActivePanel('object');
  };

  const handleSelectObjectById = (objectId: string) => {
    const found = analysis?.objects.find((o) => o.id === objectId);
    if (found) {
      handleSelectObject(found);
    }
  };

  const handleSendObjectMessage = async (text: string): Promise<string | null> => {
    if (!analysis || !selectedObjectId) return null;
    const targetObj = analysis.objects.find((o) => o.id === selectedObjectId);
    if (!targetObj) return null;

    const existing = objectChats[targetObj.id] || [];
    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const nextHistory = [...existing, userMsg];
    setObjectChats((prev) => ({ ...prev, [targetObj.id]: nextHistory }));

    if (analysis.mode === 'demo') {
      const reply = getDemoObjectReply(targetObj.id, text);
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: reply,
        mode: 'demo',
        timestamp: Date.now(),
      };
      setObjectChats((prev) => ({ ...prev, [targetObj.id]: [...nextHistory, botMsg] }));
      return reply;
    }

    setIsSendingChat(true);
    try {
      const res = await sendObjectChat({
        sceneDescription: analysis.scene_description,
        object: targetObj,
        allObjects: analysis.objects,
        history: existing,
        message: text,
        imageDataUrl,
      });
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: res.reply,
        mode: res.mode,
        warning: res.warning,
        timestamp: Date.now(),
      };
      setObjectChats((prev) => ({ ...prev, [targetObj.id]: [...nextHistory, botMsg] }));
      return res.reply;
    } catch (err) {
      const fallback = `(${targetObj.name} — connection issue) ${targetObj.short_description}`;
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: fallback,
        mode: 'fallback',
        warning: err instanceof Error ? err.message : 'Backend unavailable.',
        timestamp: Date.now(),
      };
      setObjectChats((prev) => ({ ...prev, [targetObj.id]: [...nextHistory, botMsg] }));
      return fallback;
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleSendSceneMessage = async (text: string): Promise<string | null> => {
    if (!analysis) return null;
    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const nextHistory = [...sceneMessages, userMsg];
    setSceneMessages(nextHistory);

    if (analysis.mode === 'demo') {
      const reply = getDemoSceneReply(text);
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: reply,
        mode: 'demo',
        timestamp: Date.now(),
      };
      setSceneMessages([...nextHistory, botMsg]);
      return reply;
    }

    setIsSendingChat(true);
    try {
      const res = await sendSceneChat({
        sceneDescription: analysis.scene_description,
        atmosphere: analysis.atmosphere,
        objects: analysis.objects,
        history: sceneMessages,
        message: text,
        imageDataUrl,
      });
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: res.reply,
        mode: res.mode,
        warning: res.warning,
        timestamp: Date.now(),
      };
      setSceneMessages([...nextHistory, botMsg]);
      return res.reply;
    } catch (err) {
      const fallback = `(Fallback) ${analysis.scene_description}`;
      const botMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: fallback,
        mode: 'fallback',
        warning: err instanceof Error ? err.message : 'Backend unavailable.',
        timestamp: Date.now(),
      };
      setSceneMessages([...nextHistory, botMsg]);
      return fallback;
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleGenerateStory = async (style: StoryStyle) => {
    if (!analysis) return;
    setStoryStyle(style);

    if (analysis.mode === 'demo') {
      setStoriesByStyle((prev) => ({ ...prev, [style]: DEMO_STORIES[style] }));
      return;
    }

    if (storiesByStyle[style]) return;

    setIsGeneratingStory(true);
    try {
      const result = await requestStory({
        sceneDescription: analysis.scene_description,
        atmosphere: analysis.atmosphere,
        objects: analysis.objects,
        style,
      });
      setStoriesByStyle((prev) => ({ ...prev, [style]: result }));
    } catch (err) {
      const featured = analysis.objects.slice(0, 3);
      const fallbackStory: StoryResult = {
        title: `A ${style.charAt(0).toUpperCase() + style.slice(1)} Tale`,
        style,
        mode: 'fallback',
        warning: err instanceof Error ? err.message : 'Could not reach backend for story generation.',
        referenced_object_ids: featured.map((o) => o.id),
        story: `Inspired by this photograph, ${featured
          .map((o) => `[[${o.id}|${o.name}]]`)
          .join(', ')} came together in a quiet moment of imagination.`,
      };
      setStoriesByStyle((prev) => ({ ...prev, [style]: fallbackStory }));
    } finally {
      setIsGeneratingStory(false);
    }
  };

  const selectedObject = analysis?.objects.find((o) => o.id === selectedObjectId) || null;

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F5F5FA]">
      <Navbar
        view={view}
        health={health}
        onGoHome={() => setView('landing')}
        onEnterUpload={() => {
          setUploadError(null);
          setView('upload');
        }}
        onExploreDemo={() => openDemo()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main>
        <AnimatePresence mode="wait">
          {view === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <LandingPage
                onEnterWorld={() => {
                  setUploadError(null);
                  setView('upload');
                }}
                onExploreDemo={(id) => openDemo(id)}
              />
            </motion.div>
          )}

          {view === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <UploadWorkspace
                health={health}
                initialFile={currentFile}
                initialPreviewUrl={currentFile ? imageUrl : null}
                isAnalyzing={isAnalyzing}
                errorMessage={uploadError}
                onClearError={() => setUploadError(null)}
                onAnalyze={runLiveAnalysis}
                onExploreDemo={() => openDemo()}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </motion.div>
          )}

          {view === 'analyzing' && (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AnalyzingScreen imageUrl={imageUrl} stage={analysisStage} />
            </motion.div>
          )}

          {view === 'explorer' && analysis && (
            <motion.div
              key="explorer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="ambient-bg min-h-[calc(100vh-65px)] py-6"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div
                  className={`grid gap-5 ${
                    activePanel !== 'none' ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
                  }`}
                >
                  <div className={activePanel !== 'none' ? 'lg:col-span-7 xl:col-span-8' : ''}>
                    <SceneViewer
                      imageUrl={imageUrl}
                      analysis={analysis}
                      health={health}
                      selectedObjectId={selectedObjectId}
                      activePanel={activePanel}
                      onSelectObject={handleSelectObject}
                      onOpenSceneChat={() => {
                        setSelectedObjectId(null);
                        setActivePanel('scene-chat');
                      }}
                      onOpenStory={() => {
                        setSelectedObjectId(null);
                        setActivePanel('story');
                        handleGenerateStory(storyStyle);
                      }}
                      onRetryAnalysis={() => {
                        if (currentFile && imageUrl) {
                          runLiveAnalysis(currentFile, imageUrl);
                        }
                      }}
                      onAnalyzeDemoLive={analyzeDemoSampleLive}
                      onResetWorkspace={() => {
                        resetSessionState();
                        setUploadError(null);
                        setView('upload');
                      }}
                    />
                  </div>

                  {activePanel !== 'none' && (
                    <div className="lg:col-span-5 xl:col-span-4">
                      <AnimatePresence mode="wait">
                        {activePanel === 'object' && selectedObject && (
                          <ObjectPanel
                            key={selectedObject.id}
                            object={selectedObject}
                            mode={analysis.mode}
                            messages={objectChats[selectedObject.id] || []}
                            isSending={isSendingChat}
                            onSendMessage={handleSendObjectMessage}
                            onClose={() => {
                              setSelectedObjectId(null);
                              setActivePanel('none');
                            }}
                          />
                        )}

                        {activePanel === 'scene-chat' && (
                          <SceneChatPanel
                            key="scene-chat"
                            mode={analysis.mode}
                            messages={sceneMessages}
                            isSending={isSendingChat}
                            onSendMessage={handleSendSceneMessage}
                            onClose={() => setActivePanel('none')}
                          />
                        )}

                        {activePanel === 'story' && (
                          <StoryPanel
                            key="story"
                            objects={analysis.objects}
                            selectedStyle={storyStyle}
                            story={storiesByStyle[storyStyle] || null}
                            isGenerating={isGeneratingStory}
                            onSelectStyle={setStoryStyle}
                            onGenerate={handleGenerateStory}
                            onSelectObjectById={handleSelectObjectById}
                            onClose={() => setActivePanel('none')}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <SettingsModal
        open={settingsOpen}
        health={health}
        onRefreshHealth={refreshHealth}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
