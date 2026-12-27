import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Palette, RotateCcw, Save, Sparkles, Type, Upload } from 'lucide-react';
import { DEFAULT_APPEARANCE, type AppearanceConfigDTO } from '../db/permissions';
import { updateAppearanceConfig } from '../lib/apiClient';
import { useAppearance } from '../contexts/AppearanceContext';
import { useToast } from '../contexts/ToastContext';
import { BrandLogo, DEFAULT_BRAND_FAVICON, DEFAULT_BRAND_LOGO } from './BrandLogo';
import { TricolorWaveBg } from './TricolorWaveBg';

const FONT_OPTIONS = [
  'Space Grotesk',
  'Sora',
  'Manrope',
  'Inter',
  'Plus Jakarta Sans',
  'DM Sans',
];

const HERO_PRESETS: { value: AppearanceConfigDTO['heroBackground']; label: string; desc: string }[] = [
  { value: 'tricolor-wave', label: 'Ambient Wave', desc: 'Subtle saffron, silver & emerald hero glow' },
  { value: 'aurora-navy', label: 'Aurora Lotus', desc: 'Soft violet, cyan & saffron radial ambience' },
  { value: 'midnight-grid', label: 'Clean Dark', desc: 'Pure dark glass surface without hero wave' },
];

const VISUAL_VARIANT_PRESETS: {
  value: AppearanceConfigDTO['visualVariant'];
  label: string;
  badge: string;
  desc: string;
  swatchClass: string;
  barClass: string;
}[] = [
  {
    value: 'aurora-mesh-glass',
    label: 'Aurora Mesh Glass',
    badge: 'Default',
    desc: 'Frosted dark glass with subtle saffron, silver & emerald ambient glow.',
    swatchClass: 'rounded-xl border-white/15 bg-gradient-to-br from-[#FF9933]/18 via-[#E2E8F0]/10 to-[#138808]/18',
    barClass: 'from-[#FF9933] via-[#E2E8F0]/80 to-[#138808]',
  },
  {
    value: 'bento-spotlight',
    label: 'Bento Spotlight',
    badge: 'Modular',
    desc: 'Elevated slate bento tiles with crisp inner highlights & cyan hover focus.',
    swatchClass: 'rounded-lg border-slate-500/35 bg-[#0F172A] shadow-[0_1px_0_0_rgba(255,255,255,0.12)_inset]',
    barClass: 'from-[#38BDF8] via-[#8B5CF6] to-[#FF9933]',
  },
  {
    value: 'editorial-grid',
    label: 'Editorial Grid',
    badge: 'Minimal',
    desc: 'Sharp hairline borders, architectural micro-grid, zero excessive glow.',
    swatchClass: 'rounded-sm border-white/25 bg-[#0B0F19]',
    barClass: 'from-[#FFB347] via-white/50 to-white/20',
  },
  {
    value: 'telemetry-accent',
    label: 'Telemetry Accent',
    badge: 'Console',
    desc: 'High-signal dot matrix backdrop, crisp cyan borders & tabular emphasis.',
    swatchClass: 'rounded border-cyan-400/35 bg-[#070D1A]',
    barClass: 'from-[#22D3EE] via-[#10B981] to-[#FF9933]',
  },
];

export function AdminAppearancePanel() {
  const { appearance, applyAppearanceToDom, refreshAppearance, hasPermission } = useAppearance();
  const { showToast } = useToast();
  const canEdit = hasPermission('manage_appearance');

  const [draft, setDraft] = useState<AppearanceConfigDTO>(appearance);
  const [saving, setSaving] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid PNG, JPG, WebP, or SVG image.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml' && result.length <= 19000) {
        updateField('logoUrl', result);
        showToast('SVG logo loaded into preview. Click Save to persist.', 'info');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const dim = 96;
        canvas.width = dim;
        canvas.height = dim;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, dim, dim);
        const scale = Math.max(dim / img.width, dim / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (dim - dw) / 2, (dim - dh) / 2, dw, dh);
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (dataUrl.length > 19500) {
          showToast('Image is too large after compression. Try hosting via URL.', 'error');
          return;
        }
        updateField('logoUrl', dataUrl);
        showToast('Logo uploaded into preview. Click Save to persist.', 'info');
      };
      img.onerror = () => showToast('Could not read image file.', 'error');
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    setDraft(appearance);
  }, [appearance]);

  // Apply temporary live preview inside DOM whenever admin edits values
  const updateField = <K extends keyof AppearanceConfigDTO>(key: K, value: AppearanceConfigDTO[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      applyAppearanceToDom(next);
      return next;
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await updateAppearanceConfig(draft);
      await refreshAppearance();
      showToast('Appearance & branding settings saved to PostgreSQL.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save appearance settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft(DEFAULT_APPEARANCE);
    applyAppearanceToDom(DEFAULT_APPEARANCE);
    showToast('Loaded default NAVARAS dark glass branding. Click Save to persist.', 'info');
  };

  const inputCls =
    'w-full rounded-lg border border-slate-700/80 bg-[#080B16] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none disabled:opacity-60';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#FF9933]" />
            Appearance &amp; Branding Settings
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Live-preview and persist colors, typography, tagline, logo, and campaign accent theme settings globally.
          </p>
        </div>
        {!canEdit && (
          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300">
            Read-only — requires Appearance &amp; Branding permission
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form Controls */}
        <form onSubmit={handleSave} className="xl:col-span-7 space-y-5 rounded-2xl border border-slate-800 bg-[#0C1224] p-6">
          {/* Colors */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Brand Color System</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {(
                [
                  { key: 'primaryColor', label: 'Primary Color' },
                  { key: 'secondaryColor', label: 'Secondary Color' },
                  { key: 'accentColor', label: 'Accent Color' },
                  { key: 'backgroundColor', label: 'Canvas Dark BG' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="rounded-xl border border-slate-800 bg-[#080B16] p-3 space-y-2">
                  <label className="block text-[11px] font-medium text-slate-400">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      disabled={!canEdit}
                      value={draft[key]}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="h-7 w-7 rounded border border-slate-700 bg-transparent cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={draft[key]}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-full min-w-0 bg-transparent text-xs font-mono text-white focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Variant Preset System */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Visual Variant Preset
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                Active: {VISUAL_VARIANT_PRESETS.find((v) => v.value === draft.visualVariant)?.label || 'Aurora Mesh Glass'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VISUAL_VARIANT_PRESETS.map((variant) => {
                const active = (draft.visualVariant || 'aurora-mesh-glass') === variant.value;
                return (
                  <button
                    key={variant.value}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => updateField('visualVariant', variant.value)}
                    className={`group rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-[#FF9933] bg-[#FF9933]/10 ring-1 ring-[#FF9933]/30'
                        : 'border-slate-800 bg-[#080B16] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`relative h-9 w-12 shrink-0 overflow-hidden border ${variant.swatchClass}`}>
                        <div className={`h-[2px] w-full bg-gradient-to-r ${variant.barClass}`} />
                        <div className="p-1.5 grid grid-cols-2 gap-1">
                          <span className="h-1.5 rounded-[2px] bg-white/25" />
                          <span className="h-1.5 rounded-[2px] bg-white/15" />
                          <span className="col-span-2 h-2 rounded-[2px] bg-white/12" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-white truncate">{variant.label}</p>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            {variant.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                          {variant.desc}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Typography */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" /> Typography
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Heading Font</label>
                <select
                  disabled={!canEdit}
                  value={draft.headingFont}
                  onChange={(e) => updateField('headingFont', e.target.value)}
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Body Font</label>
                <select
                  disabled={!canEdit}
                  value={draft.bodyFont}
                  onChange={(e) => updateField('bodyFont', e.target.value)}
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Identity & Assets */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Identity &amp; Assets</h3>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Global Brand Slogan / Tagline</label>
              <input
                disabled={!canEdit}
                maxLength={180}
                value={draft.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                placeholder="NAVARAS – ONE CAMPUS. MANY MINDS. ONE INNOVATIVE INDIA."
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs text-slate-300">Logo Asset URL</label>
                  {canEdit && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FF9933] hover:text-[#FFB347]"
                      >
                        <Upload className="w-3 h-3" /> Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField('logoUrl', DEFAULT_BRAND_LOGO)}
                        className="text-[11px] font-medium text-slate-400 hover:text-white"
                      >
                        Default
                      </button>
                    </div>
                  )}
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <input
                  disabled={!canEdit}
                  value={draft.logoUrl}
                  onChange={(e) => updateField('logoUrl', e.target.value)}
                  placeholder={DEFAULT_BRAND_LOGO}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs text-slate-300">Favicon URL</label>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => updateField('faviconUrl', DEFAULT_BRAND_FAVICON)}
                      className="text-[11px] font-medium text-slate-400 hover:text-white"
                    >
                      Default
                    </button>
                  )}
                </div>
                <input
                  disabled={!canEdit}
                  value={draft.faviconUrl}
                  onChange={(e) => updateField('faviconUrl', e.target.value)}
                  placeholder={DEFAULT_BRAND_FAVICON}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Hero & Campaign Accent Controls */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Hero &amp; Campaign Accent Themes
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {HERO_PRESETS.map((preset) => {
                const active = draft.heroBackground === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => updateField('heroBackground', preset.value)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#FF9933] bg-[#FF9933]/10'
                        : 'border-slate-800 bg-[#080B16] hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-semibold text-white">{preset.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{preset.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <label
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#080B16] px-3.5 py-2.5 cursor-pointer"
                title="Enable or disable the Hero ambient wave and subtle section radial glows"
              >
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={draft.showTricolorAnimation}
                  onChange={(e) => updateField('showTricolorAnimation', e.target.checked)}
                  className="h-4 w-4 accent-[#FF9933]"
                />
                <span className="text-xs font-medium text-slate-200">Campaign Accent Themes</span>
              </label>

              <div>
                <select
                  disabled={!canEdit}
                  aria-label="Animation intensity"
                  value={draft.animationIntensity}
                  onChange={(e) =>
                    updateField('animationIntensity', e.target.value as AppearanceConfigDTO['animationIntensity'])
                  }
                  className={inputCls}
                >
                  <option value="subtle">Subtle Motion</option>
                  <option value="balanced">Balanced Motion</option>
                  <option value="vivid">Vivid Motion</option>
                </select>
              </div>

              <div>
                <select
                  disabled={!canEdit}
                  aria-label="Default theme"
                  value={draft.defaultTheme}
                  onChange={(e) =>
                    updateField('defaultTheme', e.target.value as AppearanceConfigDTO['defaultTheme'])
                  }
                  className={inputCls}
                >
                  <option value="dark">Default: Dark Theme</option>
                  <option value="light">Default: Light Theme</option>
                </select>
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-800">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#080B16] transition-opacity disabled:opacity-60"
                style={{ backgroundColor: draft.primaryColor }}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Settings...' : 'Save Appearance Settings'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800/70"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Defaults
              </button>
            </div>
          )}
        </form>

        {/* Live Preview */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Live Brand Preview</h3>
              <span className="font-mono text-[11px] text-slate-500">
                {draft.headingFont} / {draft.bodyFont}
              </span>
            </div>

            <div
              className="nv-hero-card nv-section-surface relative overflow-hidden border p-6 min-h-[300px] flex flex-col justify-between"
              style={{ backgroundColor: draft.backgroundColor }}
            >
              <div className="nv-accent-bar absolute top-0 inset-x-0" aria-hidden="true" />
              <TricolorWaveBg
                visible={draft.heroBackground === 'tricolor-wave' && draft.showTricolorAnimation}
                intensity={draft.animationIntensity}
                showParticles={false}
              />
              {draft.heroBackground === 'aurora-navy' && draft.showTricolorAnimation && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    background: `radial-gradient(ellipse at 20% 20%, ${draft.secondaryColor}, transparent 60%), radial-gradient(ellipse at 80% 80%, ${draft.accentColor}, transparent 60%)`,
                  }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
                <BrandLogo size={34} logoUrl={draft.logoUrl} onDark />
                <span className="text-[11px] font-medium" style={{ color: draft.accentColor }}>
                  {draft.defaultTheme === 'dark' ? 'Dark Default' : 'Light Default'}
                </span>
              </div>

              <div className="nv-surface-card relative z-10 my-5 border px-4 py-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                  {VISUAL_VARIANT_PRESETS.find((v) => v.value === draft.visualVariant)?.label || 'Aurora Mesh Glass'}
                </p>
                <p className="text-[10px] font-mono text-slate-400 mt-1">
                  {draft.showTricolorAnimation
                    ? `Accents On · ${
                        HERO_PRESETS.find((p) => p.value === draft.heroBackground)?.label || 'Ambient Wave'
                      }`
                    : 'Accents Off · Clean Dark Surface'}
                </p>
              </div>

              <div className="relative z-10 space-y-3">
                <p
                  className="text-lg font-bold leading-tight text-white"
                  style={{ fontFamily: `"${draft.headingFont}", sans-serif` }}
                >
                  Where Ideas Connect, Innovation Begins.
                </p>
                <p
                  className="text-xs text-slate-300 leading-relaxed"
                  style={{ fontFamily: `"${draft.bodyFont}", sans-serif` }}
                >
                  {draft.tagline}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#080B16]"
                    style={{ backgroundColor: draft.primaryColor }}
                  >
                    Primary CTA
                  </span>
                  <span
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: draft.secondaryColor }}
                  >
                    Secondary
                  </span>
                  <span
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    style={{ borderColor: draft.accentColor, color: draft.accentColor }}
                  >
                    Accent
                  </span>
                </div>
              </div>
            </div>

            <div className="nv-accent-bar w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
