import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { validateImageFile } from '../utils/fileValidation';

describe('SceneShift Frontend User Journey', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'ok',
          ai_configured: false,
          provider: 'openai',
          model: 'gpt-4o-mini',
          max_image_size_mb: 10,
        }),
      })
    );
  });

  it('renders the landing page with headline and primary/secondary CTAs', async () => {
    render(<App />);
    expect(screen.getByText(/What if everything around you could/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enter Your World/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore Demo/i })).toBeInTheDocument();
  });

  it('opens offline Demo Mode without API key, displays hotspots, and supports object chat + story links', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Explore Demo/i }));

    // Demo badge and hotspots appear
    expect(await screen.findByText(/Demo Mode · Pre-generated Examples/i)).toBeInTheDocument();
    const espressoHotspot = screen.getByTestId('hotspot-obj_002');
    expect(espressoHotspot).toBeInTheDocument();
    expect(espressoHotspot).toHaveStyle({ left: '32%', top: '41%' });

    // Click hotspot to open Object Panel
    await user.click(espressoHotspot);
    expect(await screen.findByRole('button', { name: /Talk to Me/i })).toBeInTheDocument();

    // Ask for an interesting fact
    await user.click(screen.getByRole('button', { name: /Interesting Fact/i }));
    await waitFor(() => {
      expect(screen.getByText(/\[Pre-generated Demo\] Here is something grounded/i)).toBeInTheDocument();
    });

    // Open Scene Chat
    await user.click(screen.getByRole('button', { name: /Talk to Scene/i }));
    expect(await screen.findByText(/Talk to the Scene/i)).toBeInTheDocument();

    // Open Bring the Scene to Life storytelling and click an object inside the story
    await user.click(screen.getByRole('button', { name: /Bring the Scene to Life/i }));
    expect(await screen.findByText(/Expedition Across the Concrete Sea/i)).toBeInTheDocument();

    // Click the Fiddle-Leaf Fig Tree reference inside the story
    const storyObjectBtns = screen.getAllByRole('button', { name: /Fiddle-Leaf Fig Tree/i });
    await user.click(storyObjectBtns[storyObjectBtns.length - 1]);
    expect(await screen.findByText(/Greetings from the tallest spot in the room/i)).toBeInTheDocument();
  });

  it('rejects unsupported image formats during validation', () => {
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const res = validateImageFile(badFile, 10);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/Unsupported/i);

    const goodFile = new File([new Uint8Array(100)], 'room.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(goodFile, 10).valid).toBe(true);
  });
});
