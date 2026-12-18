import {
  DEMO_LAYOUTS,
  DEMO_PHOTOS,
  DEMO_TEMPLATES,
  getCropStyle,
  getDefaultFrame,
  getDemoFramesForLayout,
  getDemoFrameTheme,
  getDemoLayout,
  getDemoTemplate,
  getShotImageSource,
} from '@/data/demo-templates';

describe('demo-templates helpers', () => {
  it('returns matching layout and falls back to the first layout', () => {
    expect(getDemoLayout('grid').id).toBe('grid');
    expect(getDemoLayout('unknown' as never)).toEqual(DEMO_LAYOUTS[0]);
  });

  it('returns matching template and falls back to the first template', () => {
    expect(getDemoTemplate('polaroid-rose').id).toBe('polaroid-rose');
    expect(getDemoTemplate('unknown' as never)).toEqual(DEMO_TEMPLATES[0]);
  });

  it('resolves the default frame for each layout', () => {
    for (const layout of DEMO_LAYOUTS) {
      const frame = getDefaultFrame(layout.id);
      expect(frame.id).toBe(layout.defaultFrameId);
      expect(frame.layout).toBe(layout.id);
      expect(frame.photoCount).toBe(layout.photoCount);
    }
  });

  it('filters frames compatible with each layout', () => {
    for (const layout of DEMO_LAYOUTS) {
      const frames = getDemoFramesForLayout(layout.id);
      expect(frames.length).toBeGreaterThan(0);
      expect(frames.every((f) => f.layout === layout.id && f.photoCount === layout.photoCount)).toBe(true);
    }
  });

  it('returns theme colors for frame themes', () => {
    expect(getDemoFrameTheme('linen').surface).toBe('#FFFEFC');
    expect(getDemoFrameTheme('sage').caption).toBe('#586548');
  });

  it('prefers captured photo URI over demo photo index', () => {
    expect(getShotImageSource(0, 'file:///tmp/photo.jpg')).toEqual({ uri: 'file:///tmp/photo.jpg' });
    expect(getShotImageSource(1, null)).toBe(DEMO_PHOTOS[1]);
    expect(getShotImageSource(null, null)).toBeNull();
  });

  it('computes percentage crop styles without exposing slot edges', () => {
    expect(getCropStyle({ zoom: 1, x: 1, y: -1 })).toEqual({
      position: 'absolute',
      width: '100%',
      height: '100%',
      left: '0%',
      top: '0%',
    });
    expect(getCropStyle({ zoom: 1.5, x: 0, y: -0.5 })).toEqual({
      position: 'absolute',
      width: '150%',
      height: '150%',
      left: '-25%',
      top: '-37.5%',
    });
  });
});
