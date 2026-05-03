---
name: Mini Jira
colors:
  surface: '#f9f9ff'
  surface-dim: '#d3daea'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eefe'
  surface-container-high: '#e2e8f8'
  surface-container-highest: '#dce2f3'
  on-surface: '#151c27'
  on-surface-variant: '#4c4546'
  inverse-surface: '#2a313d'
  inverse-on-surface: '#ebf1ff'
  outline: '#7e7576'
  outline-variant: '#cfc4c5'
  surface-tint: '#5e5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1b1b1b'
  on-primary-container: '#848484'
  inverse-primary: '#c6c6c6'
  secondary: '#5c5f60'
  on-secondary: '#ffffff'
  secondary-container: '#e1e3e4'
  on-secondary-container: '#626566'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1b1b1b'
  on-tertiary-container: '#848484'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c6'
  on-primary-fixed: '#1b1b1b'
  on-primary-fixed-variant: '#474747'
  secondary-fixed: '#e1e3e4'
  secondary-fixed-dim: '#c5c7c8'
  on-secondary-fixed: '#191c1d'
  on-secondary-fixed-variant: '#454748'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c6'
  on-tertiary-fixed: '#1b1b1b'
  on-tertiary-fixed-variant: '#474747'
  background: '#f9f9ff'
  on-background: '#151c27'
  surface-variant: '#dce2f3'
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-base:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  code:
    fontFamily: monospace
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  container-margin: 40px
  kanban-gutter: 20px
---

## Brand & Style

This design system is rooted in the principles of **Minimalism** and the functional elegance of modern Apple interfaces. It prioritizes clarity, whitespace, and a high signal-to-noise ratio to reduce cognitive load in a high-intensity productivity environment.

The design language uses a restrained palette to ensure that user content—the tickets and data—remains the focal point. By employing soft grays and crisp blacks, the UI evokes a sense of professional calm and precision. The aesthetic is "utilitarian-premium," focusing on refined details like pixel-perfect borders and subtle depth rather than decorative elements.

## Colors

The palette is strictly monochromatic with functional accents. 
- **Surface**: Pure white (#FFFFFF) is used for primary cards and workspace areas. A soft off-white/gray (#F9FAFB) provides secondary background layering.
- **Borders**: Subtle dividers use #E5E7EB to define structure without creating visual noise.
- **Accents**: Pure black (#000000) is reserved for primary actions and key text to ensure high contrast.
- **Semantic Logic**: Priorities utilize semi-transparent or soft versions of the status colors. The goal is to provide enough color to categorize at a glance without breaking the minimalist aesthetic.

## Typography

This design system relies on **Inter** for its exceptional legibility and systematic feel.
- **Headlines**: Large titles use tighter letter-spacing and semi-bold weights to mimic SF Pro's editorial feel.
- **Body**: The standard size is 14px for optimal information density. 
- **Labels**: Small, uppercase labels with increased letter-spacing are used for Kanban headers and metadata tags to distinguish them from interactive text.
- **Hierarchy**: Contrast is achieved through weight and color (Black for titles, Gray-500 for secondary info) rather than dramatic size shifts.

## Layout & Spacing

The layout utilizes a **Fixed-Fluid Hybrid** model. The sidebar and Kanban navigation are fixed-width, while the central workspace expands.
- **The Kanban Board**: Columns are arranged horizontally with a 20px gutter. Each column has a maximum width of 320px to maintain readability.
- **Spacing Rhythm**: A 4px baseline grid ensures consistent alignment. Padding inside ticket cards should be a uniform 16px (md).
- **Margins**: Large external margins (40px) provide visual "breathing room," preventing the interface from feeling cluttered despite high data density.

## Elevation & Depth

This design system uses **Tonal Layers** supplemented by **Ambient Shadows**.
- **Level 0**: Background surface (bg-gray-50).
- **Level 1**: Kanban columns and sidebars (flat, no shadow, subtle border).
- **Level 2**: Ticket cards (White background, 1px border #E5E7EB, and a very soft 0 1px 3px rgba(0,0,0,0.05) shadow).
- **Level 3**: Modals and Pop-overs (White background, 0 10px 25px rgba(0,0,0,0.1) shadow for significant lift).

Depth is communicated through the physical metaphor of paper on a desk: cards sit on top of columns, which sit on top of the workspace.

## Shapes

The shape language is consistently "Soft-Rounded."
- **Small Elements**: Checkboxes and small tags use a 4px (rounded-sm) radius.
- **Medium Elements**: Ticket cards and input fields use a **10px** radius to strike a balance between modern and professional.
- **Large Elements**: Kanban columns and main containers use a 12px (rounded-lg) radius.
- **Pills**: Action buttons and priority badges may use full-round "pill" shapes to differentiate them from structural containers.

## Components

### Buttons
- **Primary**: Solid black with white text. High contrast, 10px corner radius.
- **Secondary**: White background with #E5E7EB border. Subtle hover effect (light gray background).

### Ticket Cards
The core of the system. Cards feature a 1px border and a subtle shadow. Priority is indicated by a 3px vertical strip on the left edge or a soft-colored label in the top right.

### Kanban Columns
Ghost-style containers with a light gray header. Titles include a numerical count (e.g., "To-Do 5") in a subtle gray badge.

### Priority Badges
Subtle backgrounds with high-contrast text:
- **Low**: Light Gray bg / Dark Gray text.
- **Medium**: Light Blue bg / Dark Blue text.
- **High**: Light Orange bg / Dark Orange text.
- **Urgent**: Light Red bg / Dark Red text.

### Form Inputs
Minimalist fields with no background (white) and a clean 1px border that turns black on focus. No heavy inner shadows.

### Navigation
Vertical sidebar on the left with icon + text combinations. Icons should be thin-stroke (2px) to match the Inter typography.