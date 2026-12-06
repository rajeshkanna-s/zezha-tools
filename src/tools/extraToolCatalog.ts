export interface ExtraToolEntry {
  id: string;
  label: string;
  desc: string;
  sectionId: string;
  sectionLabel: string;
  color: string;
  studio: string;
}

export const EXTRA_TOOLS_CATALOG: ExtraToolEntry[] = [
  {
    "id": "photo-editor",
    "label": "Photo Editor",
    "desc": "Crop, adjust, filter, annotate and layer photos.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImagePhotoEditorStudio"
  },
  {
    "id": "screenshot-studio",
    "label": "Screenshot Studio",
    "desc": "Frame screenshots with backgrounds, shadows and annotations.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "image-convert",
    "label": "Image Converter",
    "desc": "Convert between PNG, JPEG, WebP and AVIF.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "image-resize",
    "label": "Image Resizer",
    "desc": "Resize by pixels or percentage with aspect lock.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImagePhotoEditorStudio"
  },
  {
    "id": "image-crop",
    "label": "Image Cropper",
    "desc": "Crop to any aspect ratio, then export.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImagePhotoEditorStudio"
  },
  {
    "id": "image-rotate",
    "label": "Image Rotator",
    "desc": "Rotate, flip and straighten images.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImagePhotoEditorStudio"
  },
  {
    "id": "image-metadata",
    "label": "Image Metadata",
    "desc": "Inspect EXIF, camera, GPS and dimensions.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "remove-metadata",
    "label": "Remove Metadata",
    "desc": "Strip EXIF and GPS data without re-encoding.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "image-optimizer",
    "label": "Image Optimizer",
    "desc": "One-click WebP optimization for the web.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "batch-resize",
    "label": "Batch Resize",
    "desc": "Resize dozens of images at once.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "batch-convert",
    "label": "Batch Converter",
    "desc": "Convert many images to one format.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "batch-compress",
    "label": "Batch Compressor",
    "desc": "Compress a whole folder of images.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "image-redact",
    "label": "Blur & Redact",
    "desc": "Hide faces, names and numbers before sharing.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-pixelate",
    "label": "Pixelate",
    "desc": "Pixelate selected areas of an image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-split",
    "label": "Image Splitter",
    "desc": "Cut an image into a grid of tiles.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-combine",
    "label": "Image Combiner",
    "desc": "Join images side by side or stacked.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "contact-sheet",
    "label": "Contact Sheet",
    "desc": "Lay out many images in a captioned grid.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "color-extractor",
    "label": "Color Extractor",
    "desc": "Pull the dominant colors out of an image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "image-palette",
    "label": "Palette from Image",
    "desc": "Turn a photo into a CSS-ready palette.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "image-dimensions",
    "label": "Image Dimensions",
    "desc": "Width, height, aspect ratio and megapixels.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "image-compare",
    "label": "Image Compare",
    "desc": "Compare two images with a slider or difference view.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-watermark",
    "label": "Image Watermark",
    "desc": "Stamp text across one or many images.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-filters",
    "label": "Image Filters",
    "desc": "Apply film looks like Noir, Warm and Matte.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImagePhotoEditorStudio"
  },
  {
    "id": "image-effects",
    "label": "Image Effects",
    "desc": "21 effects: duotone, halftone, sketch, emboss, edges, posterize and more.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "grayscale-image",
    "label": "Grayscale Image",
    "desc": "Convert a photo to black and white.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "sepia-filter",
    "label": "Sepia Filter",
    "desc": "Warm vintage brown tones.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "invert-image",
    "label": "Invert Colors",
    "desc": "Negative of an image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "duotone-generator",
    "label": "Duotone Effect",
    "desc": "Map shadows and highlights to two colors.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "posterize-image",
    "label": "Posterize Image",
    "desc": "Reduce to a few color levels.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "threshold-image",
    "label": "Black & White Threshold",
    "desc": "Pure black and white, adjustable cutoff.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "emboss-image",
    "label": "Emboss Effect",
    "desc": "Raised relief look.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "edge-detection",
    "label": "Edge Detection",
    "desc": "Sobel edges: outlines of an image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "photo-to-sketch",
    "label": "Photo to Pencil Sketch",
    "desc": "Turn a photo into a pencil drawing.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "halftone-generator",
    "label": "Halftone Generator",
    "desc": "Comic-style dot screens.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "pixel-art-maker",
    "label": "Pixelate Image",
    "desc": "Blocky pixel-art look for the whole image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "colorize-image",
    "label": "Colorize Image",
    "desc": "Tint a whole image with one color.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "vignette-effect",
    "label": "Vignette",
    "desc": "Darken the edges to focus attention.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "film-grain",
    "label": "Film Grain",
    "desc": "Add analog grain and noise.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "blur-image",
    "label": "Blur Image",
    "desc": "Blur a whole image (for backgrounds).",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "sharpen-image",
    "label": "Sharpen Image",
    "desc": "Crisper detail.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "gamma-correction",
    "label": "Gamma Correction",
    "desc": "Brighten or darken midtones.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "hue-shift",
    "label": "Hue Shift",
    "desc": "Rotate every color around the color wheel.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "solarize-image",
    "label": "Solarize",
    "desc": "Partially inverted, surreal tones.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageEffectsStudio"
  },
  {
    "id": "image-color-blindness",
    "label": "Color Blindness Check (Image)",
    "desc": "Preview a screenshot or chart under four types of color blindness.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "image-viewer",
    "label": "Image Viewer",
    "desc": "Zoom, pan and flip through images with the keyboard.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "image-transform",
    "label": "Rotate, Flip & Crop (Batch)",
    "desc": "Rotate, flip, crop to a ratio and frame, one image or hundreds.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "image-flip",
    "label": "Image Flipper",
    "desc": "Mirror an image horizontally or vertically.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "batch-rotate",
    "label": "Batch Rotate",
    "desc": "Rotate or flip many images at once.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "batch-crop",
    "label": "Batch Crop to Ratio",
    "desc": "Crop many images to 1:1, 4:5, 16:9 and more.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "image-border",
    "label": "Add Border & Frame",
    "desc": "Borders, padding, shadows and a background around photos.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "rounded-corners",
    "label": "Rounded Corners",
    "desc": "Round the corners of any image (transparent PNG).",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "circle-crop",
    "label": "Circle Crop",
    "desc": "Crop to a circle, for avatars and profile photos.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageTransformStudio"
  },
  {
    "id": "screenshot-stitch-vertical",
    "label": "Stitch Screenshots (Vertical)",
    "desc": "Combine screenshots into one long image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "screenshot-stitch-horizontal",
    "label": "Stitch Images (Side by Side)",
    "desc": "Join images left to right.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCombineViewerStudio"
  },
  {
    "id": "browser-mockup",
    "label": "Browser Mockup",
    "desc": "Put a screenshot in a browser window.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "macos-window-frame",
    "label": "macOS Window Frame",
    "desc": "Screenshot in a macOS window with traffic lights.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "windows-window-frame",
    "label": "Windows Window Frame",
    "desc": "Screenshot in a Windows-style title bar.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "phone-mockup",
    "label": "Phone Mockup",
    "desc": "Screenshot inside a modern phone frame.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "laptop-mockup",
    "label": "Laptop Mockup",
    "desc": "Screenshot on a laptop screen.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ScreenshotMockupStudio"
  },
  {
    "id": "jpg-to-png",
    "label": "JPG to PNG",
    "desc": "Convert JPG images to PNG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "png-to-jpg",
    "label": "PNG to JPG",
    "desc": "Convert PNG images to JPG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "jpg-to-webp",
    "label": "JPG to WebP",
    "desc": "Convert JPG images to WebP, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "png-to-webp",
    "label": "PNG to WebP",
    "desc": "Convert PNG images to WebP, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "webp-to-jpg",
    "label": "WebP to JPG",
    "desc": "Convert WebP images to JPG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "webp-to-png",
    "label": "WebP to PNG",
    "desc": "Convert WebP images to PNG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "avif-to-jpg",
    "label": "AVIF to JPG",
    "desc": "Convert AVIF images to JPG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "avif-to-png",
    "label": "AVIF to PNG",
    "desc": "Convert AVIF images to PNG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "bmp-to-png",
    "label": "BMP to PNG",
    "desc": "Convert BMP images to PNG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "gif-to-png",
    "label": "GIF to PNG",
    "desc": "Convert GIF images to PNG, one or many.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "gif-maker",
    "label": "GIF Maker",
    "desc": "Animated GIFs from a sequence of images.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "favicon-generator",
    "label": "Favicon Generator",
    "desc": "favicon.ico, PNG favicons, Apple touch and PWA icons from a logo or letter.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "text-favicon",
    "label": "Letter / Emoji Favicon",
    "desc": "A favicon from a letter, initials or an emoji.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "image-to-ico",
    "label": "Image to ICO",
    "desc": "Convert PNG, JPG or SVG to a multi-size .ico file.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "app-icon-generator",
    "label": "App Icon Generator",
    "desc": "Every iOS and Android launcher icon size from one image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "remove-background",
    "label": "Remove Solid Background",
    "desc": "Make plain or white backgrounds transparent, logos, products, signatures.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "BackgroundRemoverStudio"
  },
  {
    "id": "remove-white-background",
    "label": "Remove White Background",
    "desc": "Turn white pixels transparent, including inside letters.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "BackgroundRemoverStudio"
  },
  {
    "id": "signature-extractor",
    "label": "Signature Extractor",
    "desc": "Lift a handwritten signature off paper as a transparent PNG.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "BackgroundRemoverStudio"
  },
  {
    "id": "green-screen-remover",
    "label": "Green Screen Remover",
    "desc": "Chroma-key green or blue backgrounds with spill suppression.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "BackgroundRemoverStudio"
  },
  {
    "id": "meme-generator",
    "label": "Meme Generator",
    "desc": "Classic top and bottom text on any image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "add-caption",
    "label": "Add Caption to Image",
    "desc": "A clean caption bar above or below an image.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "add-text-to-image",
    "label": "Add Text to Image",
    "desc": "Place text with outline, font and position on a photo.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "image-to-ascii",
    "label": "Image to ASCII Art",
    "desc": "Text art from an image, plain, Unicode blocks or coloured HTML.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "sprite-sheet-generator",
    "label": "Sprite Sheet Generator",
    "desc": "Pack icons or frames into one PNG with CSS and JSON.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "placeholder-image",
    "label": "Placeholder Image Generator",
    "desc": "Dummy images of any size as PNG, JPG, WebP or SVG.",
    "sectionId": "image-tools",
    "sectionLabel": "Image Tools",
    "color": "bg-pink-500",
    "studio": "ImageCreativeStudio"
  },
  {
    "id": "pdf-studio",
    "label": "PDF Studio",
    "desc": "Organize, annotate, sign and watermark, all in one workspace.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-viewer",
    "label": "PDF Viewer",
    "desc": "Fast, private PDF reading with zoom and search.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-extract",
    "label": "Extract Pages",
    "desc": "Pick pages and save them as a new PDF.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-reorder",
    "label": "Reorder Pages",
    "desc": "Drag pages into a new order.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-rotate",
    "label": "Rotate Pages",
    "desc": "Turn individual pages or all of them.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-duplicate",
    "label": "Duplicate Pages",
    "desc": "Copy pages within a document.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-reverse",
    "label": "Reverse Pages",
    "desc": "Flip the page order.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-annotate",
    "label": "PDF Annotator",
    "desc": "Highlight, underline, draw and comment.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-sign",
    "label": "Sign PDF",
    "desc": "Draw or type a signature and place it.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-to-text",
    "label": "PDF to Text",
    "desc": "Extract the text layer from every page.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-inspector",
    "label": "PDF Metadata",
    "desc": "View and edit title, author and document info.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-remove-metadata",
    "label": "Remove PDF Metadata",
    "desc": "Strip author, software and XMP metadata.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-size-analyzer",
    "label": "PDF Size Analyzer",
    "desc": "See what makes a PDF large: images, fonts, pages.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-watermark",
    "label": "Add Watermark",
    "desc": "Stamp text diagonally across pages.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-page-numbers",
    "label": "Add Page Numbers",
    "desc": "Number pages with your choice of format and position.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-images",
    "label": "Extract PDF Images",
    "desc": "Save the images embedded inside a PDF.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-screenshot",
    "label": "PDF Screenshot",
    "desc": "Capture a region of a page as a crisp PNG.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-delete-blank",
    "label": "Remove Pages by Range",
    "desc": "Drop page ranges like 2-4, 9.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-compare",
    "label": "Compare PDFs",
    "desc": "Side-by-side, overlay, blink and difference views with per-page change scores.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-redact",
    "label": "Redact PDF (secure)",
    "desc": "Black out text so it’s truly removed, search or draw, then flatten.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-header-footer",
    "label": "PDF Header & Footer",
    "desc": "Add file name, dates and page numbers to the top and bottom.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-add-date",
    "label": "Add Date to PDF",
    "desc": "Stamp today’s (or any) date on every page.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-bates",
    "label": "Bates Numbering",
    "desc": "Sequential legal numbering like ACME-000001.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfStampRedactStudio"
  },
  {
    "id": "pdf-flatten",
    "label": "Flatten PDF Form",
    "desc": "Turn filled-in form fields into fixed page content.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-structure",
    "label": "PDF Structure Inspector",
    "desc": "Version, pages, fonts, attachments, color spaces and annotations.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-page-counter",
    "label": "PDF Page Counter",
    "desc": "How many pages: plus paper sizes and orientation.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-page-dimensions",
    "label": "PDF Page Size & Orientation",
    "desc": "Exact size, paper name, rotation and boxes for every page.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-version",
    "label": "PDF Version Checker",
    "desc": "PDF version, encryption, tagging and fast web view.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-fonts",
    "label": "PDF Font Inspector",
    "desc": "Which fonts are used, embedded or substituted.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-attachments",
    "label": "PDF Attachment Extractor",
    "desc": "List and save files embedded inside a PDF.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-color-space",
    "label": "PDF Color Space Inspector",
    "desc": "Image color spaces (RGB, CMYK, gray) and annotation types.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "text-to-pdf",
    "label": "Text to PDF",
    "desc": "Turn plain text into a clean, paginated PDF.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "markdown-to-pdf",
    "label": "Markdown to PDF",
    "desc": "Print Markdown as a styled PDF (any language).",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pptx-to-pdf",
    "label": "PowerPoint to PDF",
    "desc": "Convert PowerPoint slides (PPTX) to a PDF, one slide per page.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-word-counter",
    "label": "PDF Word Counter",
    "desc": "Words, characters, reading time and per-page counts.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-to-html",
    "label": "PDF to HTML",
    "desc": "Convert the text layer into simple semantic HTML.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-presentation",
    "label": "PDF Presentation Mode",
    "desc": "Full-screen slides with keyboard navigation.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfViewerStudio"
  },
  {
    "id": "pdf-to-webp",
    "label": "PDF to WebP",
    "desc": "Render pages as WebP images (where the browser supports it).",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-to-jpg",
    "label": "PDF to JPG",
    "desc": "Render pages as JPEG images.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-to-png",
    "label": "PDF to PNG",
    "desc": "Render pages as lossless PNG images.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfConvertExtractStudio"
  },
  {
    "id": "pdf-extract-odd-even",
    "label": "Extract Odd or Even Pages",
    "desc": "Split out odd or even pages (e.g. for duplex scans).",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-unlock",
    "label": "Unlock PDF",
    "desc": "Remove a PDF’s password or printing/copying restrictions.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-protect",
    "label": "Protect PDF",
    "desc": "Encrypt a PDF with a password (AES-256).",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-change-password",
    "label": "Change PDF Password",
    "desc": "Replace the password or permissions of a protected PDF.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-restrict",
    "label": "Restrict PDF Permissions",
    "desc": "Block copying, editing or printing without an open password.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfInspectSecurityStudio"
  },
  {
    "id": "pdf-n-up",
    "label": "N-up PDF (Pages per Sheet)",
    "desc": "Put 2, 4, 6, 9 or 16 pages on each sheet to save paper.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-booklet",
    "label": "PDF Booklet Maker",
    "desc": "Impose pages for printing and folding into a booklet.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-resize",
    "label": "Resize PDF Pages",
    "desc": "Scale pages to A4, Letter, A3, A5 or Legal.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-margins",
    "label": "Add Margins to PDF",
    "desc": "Add white space around pages for binding or notes.",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "pdf-interleave",
    "label": "Merge Front & Back Scans",
    "desc": "Interleave two PDFs: front 1, back 1, front 2….",
    "sectionId": "convertors",
    "sectionLabel": "Convertors",
    "color": "bg-orange-500",
    "studio": "PdfTransformOpsStudio"
  },
  {
    "id": "csv-studio",
    "label": "CSV Studio",
    "desc": "Explore, profile, clean, chart and export tabular data.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "json-studio",
    "label": "JSON Studio",
    "desc": "Format, validate, explore and convert JSON.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "csv-analyzer",
    "label": "CSV Analyzer",
    "desc": "Column types, statistics, distributions and outliers.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-cleaner",
    "label": "CSV Cleaner",
    "desc": "Trim, dedupe, rename, split and convert columns.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-chart",
    "label": "CSV Charts",
    "desc": "Bar, line, histogram, scatter and pie charts.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-duplicates",
    "label": "Duplicate Row Finder",
    "desc": "Count and remove exact duplicate rows.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-missing",
    "label": "Missing Value Analyzer",
    "desc": "Find empty cells per column at a glance.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-split-column",
    "label": "Column Splitter",
    "desc": "Split one column into several by a delimiter.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-merge-columns",
    "label": "Column Merger",
    "desc": "Join columns into one with a separator.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-sort-filter",
    "label": "Sort & Filter Data",
    "desc": "Sort by any column and filter rows instantly.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "json-viewer",
    "label": "JSON Viewer",
    "desc": "Collapsible tree view for large documents.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "json-schema",
    "label": "JSON Schema Generator",
    "desc": "Infer a JSON Schema from sample data.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "tsv-to-csv",
    "label": "TSV to CSV",
    "desc": "Tab-separated to comma-separated, with correct quoting.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-to-tsv",
    "label": "CSV to TSV",
    "desc": "Comma-separated to tab-separated.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-delimiter-converter",
    "label": "CSV Delimiter Converter",
    "desc": "Switch between comma, semicolon, tab and pipe.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-validator",
    "label": "CSV Validator",
    "desc": "Find ragged rows, duplicate headers and parse errors.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "csv-formatter",
    "label": "CSV Formatter",
    "desc": "Normalize quoting, trim cells and fix line endings.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "CsvDataStudio"
  },
  {
    "id": "statistics-calculator",
    "label": "Statistics Calculator",
    "desc": "Mean, median, mode, standard deviation, percentiles and outliers.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "standard-deviation",
    "label": "Standard Deviation Calculator",
    "desc": "Sample and population standard deviation and variance.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "percentile-calculator",
    "label": "Percentile Calculator",
    "desc": "Quartiles, IQR and P10–P99.",
    "sectionId": "data-tools",
    "sectionLabel": "Data Tools",
    "color": "bg-emerald-600",
    "studio": "JsonStatisticsStudio"
  },
  {
    "id": "regex-library",
    "label": "Regex Patterns",
    "desc": "Ready-made patterns for emails, URLs, dates and more.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "base64-decode",
    "label": "Base64 Decoder",
    "desc": "Decode Base64 back to text or a file.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "url-decoder",
    "label": "URL Decoder",
    "desc": "Decode percent-encoded URLs and parameters.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "html-entities",
    "label": "HTML Encoder",
    "desc": "Escape text as HTML entities.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "html-decode",
    "label": "HTML Decoder",
    "desc": "Turn &amp; and &#x27; back into characters.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "nanoid-generator",
    "label": "Nano ID Generator",
    "desc": "Short, URL-safe random IDs with custom alphabets.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "sql-minifier",
    "label": "SQL Minifier",
    "desc": "Collapse SQL onto a single line.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "yaml-formatter",
    "label": "YAML Formatter",
    "desc": "Validate and format YAML, convert to JSON.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "yaml-json",
    "label": "YAML ⇄ JSON",
    "desc": "Convert between YAML and JSON both ways.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "xml-formatter",
    "label": "XML Formatter",
    "desc": "Pretty-print, minify and validate XML.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "xml-validator",
    "label": "XML Validator",
    "desc": "Check that XML is well-formed.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "http-status",
    "label": "HTTP Status Codes",
    "desc": "Every status code with meaning and usage.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "mime-lookup",
    "label": "MIME Type Lookup",
    "desc": "Find the MIME type for an extension, or the reverse.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "user-agent",
    "label": "User-Agent Inspector",
    "desc": "Parse browser, engine, OS and device from a UA string.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "browser-info",
    "label": "Browser Info",
    "desc": "Screen, features and capabilities of this browser.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "keyboard-tester",
    "label": "Keyboard Inspector",
    "desc": "See key, code and modifiers for any keypress, plus app shortcuts.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "hex-encoder",
    "label": "Hex Encoder",
    "desc": "Text to hexadecimal UTF-8 bytes.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "hex-decoder",
    "label": "Hex Decoder",
    "desc": "Hexadecimal bytes back to text.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "binary-converter",
    "label": "Text ⇄ Binary",
    "desc": "Text to 8-bit binary and back.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "ascii-converter",
    "label": "Text ⇄ ASCII Codes",
    "desc": "Characters to decimal byte values and back.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "octal-converter",
    "label": "Text ⇄ Octal",
    "desc": "Characters to octal byte values.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "unicode-converter",
    "label": "Unicode Escape Converter",
    "desc": "Text ⇄ \\u escapes, code points and back.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "code-point-converter",
    "label": "Text ⇄ Unicode Code Points",
    "desc": "U+0041 notation for every character.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "base32-encoder",
    "label": "Base32 Encode / Decode",
    "desc": "RFC 4648 Base32 (used by TOTP secrets).",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "rot13",
    "label": "ROT13",
    "desc": "The classic letter-rotation cipher.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "morse-code",
    "label": "Morse Code Translator",
    "desc": "Text ⇄ Morse code.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "unicode-inspector",
    "label": "Unicode Character Inspector",
    "desc": "Code point, UTF-8/16 bytes and type of every character.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "json-sort-keys",
    "label": "JSON Sort Keys",
    "desc": "Alphabetize keys at every level.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "json-unflatten",
    "label": "JSON Unflatten",
    "desc": "Dot-path keys back to nested JSON.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "json-escape",
    "label": "JSON Escape",
    "desc": "Turn text into a JSON string literal.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "json-unescape",
    "label": "JSON Unescape",
    "desc": "Turn a JSON string literal back into text.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "json-to-typescript",
    "label": "JSON to TypeScript",
    "desc": "Generate interfaces from a JSON sample.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "EncodingJsonTransformStudio"
  },
  {
    "id": "url-parser",
    "label": "URL Parser",
    "desc": "Break a URL into protocol, host, path, query and fragment.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "url-cleaner",
    "label": "URL Cleaner",
    "desc": "Strip utm_, fbclid, gclid and other tracking from links.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "utm-cleaner",
    "label": "UTM Cleaner",
    "desc": "Remove UTM campaign parameters from a link.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "query-string-builder",
    "label": "Query String Builder",
    "desc": "Build properly encoded ?key=value strings.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "query-string-parser",
    "label": "Query String Parser",
    "desc": "See every parameter in a URL, decoded.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "utm-builder",
    "label": "UTM Link Builder",
    "desc": "Campaign URLs with utm_source, medium and campaign.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "http-client",
    "label": "HTTP Client",
    "desc": "Send GET, POST, PUT, PATCH and DELETE requests from your browser.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "curl-converter",
    "label": "cURL Converter",
    "desc": "Turn a cURL command into fetch, Axios, Python, Go or PHP.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "curl-generator",
    "label": "cURL Generator",
    "desc": "Build a cURL command from a request form.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "fetch-generator",
    "label": "fetch() Code Generator",
    "desc": "JavaScript fetch code for any request.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "axios-generator",
    "label": "Axios Code Generator",
    "desc": "Axios request code for any request.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "httpie-generator",
    "label": "HTTPie Command Generator",
    "desc": "HTTPie commands for any request.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "http-headers-reference",
    "label": "HTTP Headers Reference",
    "desc": "What every common request and response header does.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "git-commands",
    "label": "Git Command Reference",
    "desc": "Everyday git commands, with undo recipes.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "ascii-table",
    "label": "ASCII Table",
    "desc": "All 128 ASCII characters with decimal, hex, octal and binary.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "gitignore-generator",
    "label": "Gitignore Generator",
    "desc": "Combine templates for Node, Python, Go, Rust, Next.js, IDEs and OSes.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "conventional-commit",
    "label": "Conventional Commit Builder",
    "desc": "Well-formed commit messages with type, scope and breaking changes.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "git-branch-name",
    "label": "Git Branch Name Generator",
    "desc": "Clean branch names from a ticket and description.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "semver-calculator",
    "label": "SemVer Calculator",
    "desc": "Parse, compare and bump versions; check npm ranges.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "semver-parser",
    "label": "SemVer Parser",
    "desc": "Major, minor, patch, pre-release and build parts.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "github-url-parser",
    "label": "GitHub URL Parser",
    "desc": "Owner, repo, branch and path, plus raw, clone and ZIP links.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "UrlHttpGitStudio"
  },
  {
    "id": "csv-to-sql",
    "label": "CSV to SQL INSERT",
    "desc": "INSERT statements (and CREATE TABLE) from CSV.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "json-to-sql",
    "label": "JSON to SQL INSERT",
    "desc": "INSERT statements from an array of JSON objects.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "sql-insert-generator",
    "label": "SQL INSERT Generator",
    "desc": "Batch INSERTs for PostgreSQL, MySQL, SQLite and SQL Server.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "sql-in-clause",
    "label": "SQL IN Clause Generator",
    "desc": "Turn a list of values into IN (…).",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "mock-data-generator",
    "label": "Mock Data Generator",
    "desc": "Synthetic users, orders and more, JSON, CSV, SQL or TypeScript.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "mock-json",
    "label": "Mock JSON Generator",
    "desc": "Synthetic JSON records from a schema.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "mock-csv",
    "label": "Mock CSV Generator",
    "desc": "Synthetic CSV datasets from a schema.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "html-formatter",
    "label": "HTML Formatter",
    "desc": "Beautify HTML with consistent indentation.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "html-minifier",
    "label": "HTML Minifier",
    "desc": "Remove whitespace and comments from HTML.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "css-formatter",
    "label": "CSS Formatter",
    "desc": "Beautify CSS rules and media queries.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "css-minifier",
    "label": "CSS Minifier",
    "desc": "Smaller CSS with strings and comments handled safely.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "html-playground",
    "label": "HTML / CSS / JS Playground",
    "desc": "Write code and see it run in a locked-down sandbox.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "css-playground",
    "label": "CSS Playground",
    "desc": "Try CSS against live HTML.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "javascript-playground",
    "label": "JavaScript Playground",
    "desc": "Run JavaScript with a console, no network access.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "regex-escape",
    "label": "Regex Escape",
    "desc": "Escape special characters so text matches literally.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "regex-splitter",
    "label": "Regex Splitter",
    "desc": "Split text on a regular expression.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "regex-match-extractor",
    "label": "Regex Match Extractor",
    "desc": "Pull every match or capture group into a list.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "jwt-generator",
    "label": "JWT Generator / Signer",
    "desc": "Sign JWTs with HS256, RS256, PS256, ES256 or EdDSA.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "subnet-calculator",
    "label": "Subnet / CIDR Calculator",
    "desc": "Network, broadcast, host range and mask for any IPv4 CIDR.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "cidr-splitter",
    "label": "Subnet Splitter",
    "desc": "Divide a network into equal smaller subnets.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "ip-range-to-cidr",
    "label": "IP Range to CIDR",
    "desc": "The smallest set of CIDR blocks covering a range.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "ipv6-calculator",
    "label": "IPv6 Calculator",
    "desc": "Compress, expand and analyse IPv6 addresses and prefixes.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "ip-converter",
    "label": "IP Address Converter",
    "desc": "IPv4 as integer, hex, binary and IPv4-mapped IPv6.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "chmod-calculator",
    "label": "chmod Calculator",
    "desc": "Unix permissions: checkboxes, octal, symbolic and umask.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "RegexNetReferenceStudio"
  },
  {
    "id": "code-to-image",
    "label": "Code to Image",
    "desc": "Beautiful highlighted code screenshots for slides and posts.",
    "sectionId": "dev-toolkit",
    "sectionLabel": "Developer Toolkit",
    "color": "bg-cyan-600",
    "studio": "SqlYamlXmlPlaygroundStudio"
  },
  {
    "id": "markdown-editor",
    "label": "Markdown Editor",
    "desc": "Write Markdown with a live, sanitized preview.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "markdown-preview",
    "label": "Markdown Preview",
    "desc": "Render a Markdown file full-width.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "text-cleaner",
    "label": "Text Cleaner",
    "desc": "Trim, dedupe, sort and clean up messy text.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "text-analyzer",
    "label": "Text Analyzer",
    "desc": "Words, sentences, paragraphs, reading time.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "word-counter",
    "label": "Word Counter",
    "desc": "Count words as you type or paste.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "character-counter",
    "label": "Character Counter",
    "desc": "Characters with and without spaces, bytes.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "reading-time",
    "label": "Reading Time",
    "desc": "Estimate reading and speaking time.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "remove-duplicate-lines",
    "label": "Remove Duplicate Lines",
    "desc": "Keep the first of every repeated line.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "sort-lines",
    "label": "Sort Lines",
    "desc": "Alphabetical, natural or by length.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "reverse-lines",
    "label": "Reverse Lines",
    "desc": "Flip the order of lines.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "remove-empty-lines",
    "label": "Remove Empty Lines",
    "desc": "Delete blank lines.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-urls",
    "label": "Extract URLs",
    "desc": "Pull every link out of text.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-emails",
    "label": "Extract Emails",
    "desc": "Find every email address.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-hashtags",
    "label": "Extract Hashtags",
    "desc": "Collect #hashtags from posts.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-mentions",
    "label": "Extract Mentions",
    "desc": "Collect @mentions from posts.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "case-converter",
    "label": "Case Converter",
    "desc": "UPPER, lower, Title, Sentence and code cases.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "camel-case",
    "label": "camelCase",
    "desc": "Convert text to camelCase.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "pascal-case",
    "label": "PascalCase",
    "desc": "Convert text to PascalCase.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "snake-case",
    "label": "snake_case",
    "desc": "Convert text to snake_case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "kebab-case",
    "label": "kebab-case",
    "desc": "Convert text to kebab-case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "slug-generator",
    "label": "Slug Generator",
    "desc": "Turn titles into clean URL slugs.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "lorem-ipsum",
    "label": "Lorem Ipsum",
    "desc": "Placeholder paragraphs, sentences or words.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "find-replace",
    "label": "Find & Replace",
    "desc": "Replace text with plain or regex search.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "line-numbers",
    "label": "Line Numbers",
    "desc": "Add or remove line numbers.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "whitespace-visualizer",
    "label": "Whitespace Visualizer",
    "desc": "Reveal tabs, NBSPs and invisible characters.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "markdown-to-html",
    "label": "Markdown to HTML",
    "desc": "Convert Markdown to clean, sanitized HTML.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "html-to-markdown",
    "label": "HTML to Markdown",
    "desc": "Convert HTML (sanitized first) into Markdown.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "markdown-toc",
    "label": "Markdown TOC Generator",
    "desc": "Table of contents with GitHub-style anchors.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "markdown-link-extractor",
    "label": "Markdown Link Extractor",
    "desc": "Every link, image and reference in a Markdown file.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "markdown-formatter",
    "label": "Markdown Formatter",
    "desc": "Consistent headings, bullets and spacing.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "duplicate-word-finder",
    "label": "Duplicate Word Finder",
    "desc": "Overused words and accidental doubles like “the the”.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "repeated-phrase-finder",
    "label": "Repeated Phrase Finder",
    "desc": "Phrases you used more than once.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "shuffle-lines",
    "label": "Shuffle Lines",
    "desc": "Randomize the order of lines.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "trim-whitespace",
    "label": "Trim Whitespace",
    "desc": "Remove spaces at the start and end of every line.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "remove-extra-spaces",
    "label": "Remove Extra Spaces",
    "desc": "Collapse runs of spaces into one.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "strip-html-tags",
    "label": "Strip HTML Tags",
    "desc": "Plain text from HTML markup.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "smart-quotes",
    "label": "Smart Quotes to Straight",
    "desc": "Replace curly quotes and apostrophes with straight ones.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-numbers",
    "label": "Extract Numbers",
    "desc": "Pull every number out of text.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "extract-phone-numbers",
    "label": "Extract Phone Numbers",
    "desc": "Find phone numbers in text.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "constant-case",
    "label": "CONSTANT_CASE",
    "desc": "Convert text to CONSTANT_CASE.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "dot-case",
    "label": "dot.case",
    "desc": "Convert text to dot.case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "path-case",
    "label": "path/case",
    "desc": "Convert text to path/case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "lowercase",
    "label": "lowercase",
    "desc": "Convert text to lowercase.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "uppercase",
    "label": "UPPERCASE",
    "desc": "Convert text to UPPERCASE.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "title-case",
    "label": "Title Case",
    "desc": "Convert text to Title Case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "sentence-case",
    "label": "Sentence case",
    "desc": "Convert text to Sentence case.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "sentence-counter",
    "label": "Sentence Counter",
    "desc": "Sentences, average length and readability.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "paragraph-counter",
    "label": "Paragraph Counter",
    "desc": "How many paragraphs, words per paragraph.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "line-counter",
    "label": "Line Counter",
    "desc": "Lines, blank lines and the longest line.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "markdown-diff",
    "label": "Markdown Diff",
    "desc": "Compare two Markdown documents line by line.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "MarkdownStudio"
  },
  {
    "id": "fancy-text-generator",
    "label": "Fancy Text Generator",
    "desc": "30 Unicode styles: bold, script, bubbles, upside-down, that paste anywhere.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "bold-text-generator",
    "label": "Bold Text Generator",
    "desc": "𝐁𝐨𝐥𝐝 Unicode text for posts and bios.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "italic-text-generator",
    "label": "Italic Text Generator",
    "desc": "𝘐𝘵𝘢𝘭𝘪𝘤 Unicode text that pastes anywhere.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "cursive-text-generator",
    "label": "Cursive Text Generator",
    "desc": "𝒮𝒸𝓇𝒾𝓅𝓉 and cursive Unicode letters.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "strikethrough-text",
    "label": "Strikethrough Text",
    "desc": "S̶t̶r̶i̶k̶e̶ through text with combining marks.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "upside-down-text",
    "label": "Upside Down Text",
    "desc": "Flip text upside down (ʇxǝʇ uʍop ǝpısdn).",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "small-caps-text",
    "label": "Small Caps Text",
    "desc": "sᴍᴀʟʟ ᴄᴀᴘs Unicode text.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "bubble-text",
    "label": "Bubble Text",
    "desc": "Ⓒⓘⓡⓒⓛⓔⓓ and squared letters.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "fancy-to-plain-text",
    "label": "Fancy Text to Plain Text",
    "desc": "Turn Unicode-styled text back into normal letters.",
    "sectionId": "text-tools",
    "sectionLabel": "Text & Markdown",
    "color": "bg-indigo-500",
    "studio": "TextTransformAnalyzerStudio"
  },
  {
    "id": "palette-generator",
    "label": "Palette Generator",
    "desc": "Harmonies, shades, tints and full scales.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "gradient-generator",
    "label": "Gradient Generator",
    "desc": "Linear, radial and conic CSS gradients.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "css-shadow",
    "label": "Shadow Generator",
    "desc": "Layered CSS box-shadows with live preview.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "border-radius",
    "label": "Border Radius",
    "desc": "Per-corner border-radius CSS.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "contrast-checker",
    "label": "Contrast Checker",
    "desc": "WCAG 2 contrast ratio for text and UI.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "type-scale",
    "label": "Type Scale",
    "desc": "Modular typographic scale as CSS.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "font-pairing",
    "label": "Font Pairing",
    "desc": "Try heading and body font combinations.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "font-inspector",
    "label": "Font Preview",
    "desc": "Preview local font files and type specimens.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "svg-tools",
    "label": "SVG Viewer",
    "desc": "Preview and inspect SVG safely.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "svg-optimizer",
    "label": "SVG Optimizer",
    "desc": "Minify SVG and strip editor metadata.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "svg-to-png",
    "label": "SVG to PNG",
    "desc": "Rasterize SVG at any size.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "svg-inspector",
    "label": "SVG Inspector",
    "desc": "viewBox, dimensions, elements and safety report.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "spacing-calculator",
    "label": "Spacing Calculator",
    "desc": "px ⇄ rem and spacing scales as CSS tokens.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "text-shadow-generator",
    "label": "Text Shadow Generator",
    "desc": "Layered, 3D and neo-brutal text shadows.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "glassmorphism-generator",
    "label": "Glassmorphism Generator",
    "desc": "Frosted-glass cards with backdrop blur.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "neumorphism-generator",
    "label": "Neumorphism Generator",
    "desc": "Soft UI surfaces: flat, concave, convex, pressed.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "neo-brutalism-generator",
    "label": "Neo-Brutalism Generator",
    "desc": "Thick borders, hard shadows and tactile states.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "css-button-generator",
    "label": "CSS Button Generator",
    "desc": "Solid, outline, soft and neo-brutal buttons with hover states.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "css-blob-generator",
    "label": "CSS Blob Generator",
    "desc": "Organic blob shapes with pure border-radius.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "css-noise-generator",
    "label": "CSS Noise Generator",
    "desc": "Grain texture as a tiny inline SVG.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "clamp-generator",
    "label": "CSS clamp() Generator",
    "desc": "Fluid font sizes and spacing between two viewport widths.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "responsive-font-calculator",
    "label": "Responsive Font Calculator",
    "desc": "Font size that scales with the viewport, as clamp().",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "color-blindness-simulator",
    "label": "Color Blindness Simulator",
    "desc": "See images and palettes as people with color vision deficiencies do.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "background-generator",
    "label": "Background Generator",
    "desc": "Wallpapers: mesh, gradients, noise and patterns at any size.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "mesh-gradient-generator",
    "label": "Mesh Gradient Generator",
    "desc": "Soft, blended multi-color gradients.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "pattern-generator",
    "label": "Pattern Generator",
    "desc": "Dots, grids, stripes, waves, checks and geometric patterns.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "noise-texture-generator",
    "label": "Noise Texture Generator",
    "desc": "Grainy textures as PNG.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "css-pattern-generator",
    "label": "CSS Pattern Generator",
    "desc": "Patterns you can copy as pure CSS backgrounds.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "ColorCssGeneratorStudio"
  },
  {
    "id": "px-to-rem",
    "label": "px ⇄ rem / em Converter",
    "desc": "Pixels to rem and em (and back) for any root size.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "viewport-calculator",
    "label": "Viewport Unit Calculator",
    "desc": "vw, vh, vmin and vmax to pixels.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "grid-calculator",
    "label": "8px Grid Calculator",
    "desc": "Snap sizes to an 8-point (or any) grid.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "golden-ratio",
    "label": "Golden Ratio Calculator",
    "desc": "Split a size by φ and build a golden type scale.",
    "sectionId": "design-tools",
    "sectionLabel": "Design & CSS",
    "color": "bg-violet-500",
    "studio": "TypographySvgLayoutStudio"
  },
  {
    "id": "batch-images",
    "label": "Batch Image Processor",
    "desc": "Resize, convert and compress many images to a ZIP.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "ImageConvertBatchStudio"
  },
  {
    "id": "file-inspector",
    "label": "File Inspector",
    "desc": "Type, signature, metadata and hex for any file.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "zip-tool",
    "label": "ZIP Extractor",
    "desc": "Browse a ZIP and extract selected files.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "zip-create",
    "label": "ZIP Creator",
    "desc": "Bundle files and folders into a ZIP.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "file-type-detector",
    "label": "File Type Detector",
    "desc": "Identify a file by its contents, not its name.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "file-size-analyzer",
    "label": "File Size Analyzer",
    "desc": "See what takes up space in a folder.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "batch-rename",
    "label": "Batch Rename",
    "desc": "Rename many files with patterns, then download as ZIP.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "duplicate-files",
    "label": "Duplicate File Finder",
    "desc": "Find identical files by content hash.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "file-compare",
    "label": "File Compare",
    "desc": "Check whether two files are byte-for-byte identical.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "folder-inspector",
    "label": "Folder Overview",
    "desc": "Count files by type across a dropped folder.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "zip-browser",
    "label": "Archive Browser",
    "desc": "Look inside ZIP files without extracting.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "hex-viewer",
    "label": "Hex Viewer",
    "desc": "Raw bytes of any file in hex and ASCII, with search and an inspector.",
    "sectionId": "file-tools",
    "sectionLabel": "File & Archive",
    "color": "bg-slate-600",
    "studio": "FileArchiveHexStudio"
  },
  {
    "id": "aspect-ratio",
    "label": "Aspect Ratio Calculator",
    "desc": "Calculate and scale dimensions by ratio.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "scientific-calculator-pro",
    "label": "Scientific Calculator Pro",
    "desc": "Full scientific calculator: trig, logs, powers, roots, factorials, nCr, memory and history.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "length-converter",
    "label": "Length Converter",
    "desc": "Convert length units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "weight-converter",
    "label": "Weight Converter",
    "desc": "Convert weight units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "temperature-converter",
    "label": "Temperature Converter",
    "desc": "Convert temperature units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "speed-converter",
    "label": "Speed Converter",
    "desc": "Convert speed units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "area-converter",
    "label": "Area Converter",
    "desc": "Convert area units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "volume-converter",
    "label": "Volume Converter",
    "desc": "Convert volume units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "bytes-converter",
    "label": "Bytes Converter",
    "desc": "Convert bytes units instantly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "percentage-change",
    "label": "Percentage Change",
    "desc": "Increase or decrease between two values.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "ratio-calculator",
    "label": "Ratio Calculator",
    "desc": "Simplify ratios and solve a : b = c : x.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "compound-interest",
    "label": "Compound Interest",
    "desc": "Growth with contributions, year by year.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "cagr-calculator",
    "label": "CAGR Calculator",
    "desc": "Compound annual growth rate between two values.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "discount-calculator",
    "label": "Discount Calculator",
    "desc": "Sale price, savings and stacked discounts.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "tip-calculator",
    "label": "Tip Calculator",
    "desc": "Tip and split the bill.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "time-calculator",
    "label": "Time Calculator",
    "desc": "Add and subtract hours, minutes and seconds.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "date-difference",
    "label": "Date Difference",
    "desc": "Days, weeks and business days between dates.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "timezone-converter",
    "label": "Time Zone Converter",
    "desc": "Compare a moment across time zones.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "dpi-calculator",
    "label": "DPI & Print Size",
    "desc": "Pixels, inches and DPI for printing.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "resolution-calculator",
    "label": "Resolution Calculator",
    "desc": "Megapixels, aspect ratio and pixel density.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "scientific-calculator",
    "label": "Scientific Calculator",
    "desc": "Trigonometry, logs, powers, factorials and history.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "simple-interest",
    "label": "Simple Interest",
    "desc": "Interest on a principal without compounding.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "inflation-calculator",
    "label": "Inflation Calculator",
    "desc": "Future cost and purchasing power over time.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "savings-goal",
    "label": "Savings Goal Calculator",
    "desc": "How long until you reach a savings target.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "rule-of-72",
    "label": "Rule of 72",
    "desc": "Years for an investment to double.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "unit-price",
    "label": "Unit Price Comparison",
    "desc": "Which pack is better value per gram, ml or piece.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "vat-calculator",
    "label": "VAT / GST / Sales Tax",
    "desc": "Add or remove tax from a price.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "average-calculator",
    "label": "Average Calculator",
    "desc": "Mean, sum and count of a list of numbers.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "weighted-average",
    "label": "Weighted Average",
    "desc": "Average where each value has a weight.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "prime-checker",
    "label": "Prime Number Checker",
    "desc": "Is it prime? Prime factorization and the next prime.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "gcd-lcm",
    "label": "GCD & LCM Calculator",
    "desc": "Greatest common divisor and least common multiple.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "factorial-calculator",
    "label": "Factorial Calculator",
    "desc": "Exact n! for large numbers.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "exponent-calculator",
    "label": "Exponent & Root Calculator",
    "desc": "Powers and nth roots.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "logarithm-calculator",
    "label": "Logarithm Calculator",
    "desc": "log in any base, ln and log₂.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "modulo-calculator",
    "label": "Modulo Calculator",
    "desc": "Modulo vs. remainder, and the integer quotient.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "quadratic-solver",
    "label": "Quadratic Equation Solver",
    "desc": "Real and complex roots of ax² + bx + c.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "fraction-calculator",
    "label": "Fraction Calculator",
    "desc": "Add, subtract, multiply and divide fractions.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "split-bill",
    "label": "Split Bill Calculator",
    "desc": "Split a bill and tip between people.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "proportion-calculator",
    "label": "Proportion Calculator",
    "desc": "Solve a : b = c : x and simplify ratios.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "mortgage-calculator",
    "label": "Mortgage Calculator",
    "desc": "Monthly payment, total interest and amortization.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "world-clock",
    "label": "World Clock",
    "desc": "Current time across cities and time zones.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "qr-generator",
    "label": "QR Code Generator",
    "desc": "Links, text, Wi-Fi, contacts and more, PNG or SVG.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "wifi-qr",
    "label": "Wi-Fi QR Code",
    "desc": "Let guests join your Wi-Fi by scanning.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "vcard-qr",
    "label": "Contact QR Code (vCard)",
    "desc": "A scannable business card.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "qr-scanner",
    "label": "QR Code Scanner",
    "desc": "Read QR codes from images, screenshots or your camera.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "barcode-generator",
    "label": "Barcode Generator",
    "desc": "Code 128, EAN-13, UPC-A, EAN-8 and Code 39.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "ean-barcode",
    "label": "EAN-13 Barcode",
    "desc": "Retail product barcodes with automatic check digit.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "upc-barcode",
    "label": "UPC-A Barcode",
    "desc": "US/Canada retail barcodes.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "week-number",
    "label": "Week Number",
    "desc": "ISO week number, day of year and week date ranges.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "iso-8601-formatter",
    "label": "ISO 8601 Formatter",
    "desc": "A date in ISO 8601, RFC 2822, Unix and more.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "relative-time",
    "label": "Relative Time",
    "desc": "“3 days ago” or “in 2 hours” for any date.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "countdown-timer",
    "label": "Countdown",
    "desc": "Live countdown to (or time since) any date.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "duration-calculator",
    "label": "Duration Calculator",
    "desc": "Add durations like 1h 30m + 2:20:00, convert to ISO 8601.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "working-days",
    "label": "Working Days Calculator",
    "desc": "Business days between dates, skipping weekends and holidays.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "add-days",
    "label": "Add / Subtract Days",
    "desc": "The date N days before or after another.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "random-number",
    "label": "Random Number Generator",
    "desc": "Secure random numbers in any range, unique or sorted.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "random-color",
    "label": "Random Color Generator",
    "desc": "Random colors with HEX, RGB and HSL.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "random-name",
    "label": "Random Name Generator",
    "desc": "Made-up names and usernames for testing.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "random-picker",
    "label": "Random Picker",
    "desc": "Pick winners or shuffle a list fairly.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "dice-roller",
    "label": "Dice Roller & Coin Flip",
    "desc": "Roll any dice (d4–d100) or flip a coin.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "number-base-converter",
    "label": "Number Base Converter",
    "desc": "Binary, octal, decimal, hex and any base 2–36, any size.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "roman-numerals",
    "label": "Roman Numeral Converter",
    "desc": "Numbers to Roman numerals and back (1–3999).",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "number-to-words",
    "label": "Number to Words",
    "desc": "Write any number out in English words.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "amount-in-words",
    "label": "Amount in Words (Cheque Writer)",
    "desc": "Money amounts written out for cheques and invoices.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "MathScienceUnitStudio"
  },
  {
    "id": "stopwatch",
    "label": "Stopwatch",
    "desc": "Precise stopwatch with lap times.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "timer",
    "label": "Countdown Timer",
    "desc": "Minutes-and-seconds timer with an alarm.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "pomodoro-timer",
    "label": "Pomodoro Timer",
    "desc": "Focus and break rounds (25/5/15) with sound.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "bmi-calculator",
    "label": "BMI Calculator",
    "desc": "Body mass index and the healthy weight range for your height.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "calorie-calculator",
    "label": "Calorie Calculator (TDEE)",
    "desc": "Daily calories to maintain, lose or gain weight.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "fuel-cost-calculator",
    "label": "Fuel Cost Calculator",
    "desc": "Trip fuel cost from distance, economy and price.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "electricity-cost-calculator",
    "label": "Electricity Cost Calculator",
    "desc": "Running cost of a device per day, month and year.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "pace-calculator",
    "label": "Running Pace Calculator",
    "desc": "Pace, speed and race-time predictions.",
    "sectionId": "utilities",
    "sectionLabel": "Utilities",
    "color": "bg-blue-600",
    "studio": "TimeFinanceQrStudio"
  },
  {
    "id": "invoice-generator",
    "label": "Invoice Generator",
    "desc": "Professional invoices with line items, tax and discounts, saved as PDF.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "receipt-generator",
    "label": "Receipt Generator",
    "desc": "Payment receipts as printable PDFs.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "quote-generator",
    "label": "Quote / Estimate Generator",
    "desc": "Price quotes with validity dates.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "bill-generator",
    "label": "Simple Bill Generator",
    "desc": "A quick bill for a customer.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "expense-report",
    "label": "Expense Report",
    "desc": "Itemized expenses for reimbursement.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "packing-slip",
    "label": "Packing Slip",
    "desc": "Shipment contents without prices.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "profit-margin",
    "label": "Profit Margin Calculator",
    "desc": "Margin, markup and profit from cost and price.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "markup-calculator",
    "label": "Markup Calculator",
    "desc": "Selling price from cost and markup.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "revenue-calculator",
    "label": "Revenue Calculator",
    "desc": "Revenue now and projected with monthly growth.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "commission-calculator",
    "label": "Commission Calculator",
    "desc": "Sales commission and total earnings.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "salary-calculator",
    "label": "Hourly ↔ Annual Salary",
    "desc": "Convert between hourly, weekly, monthly and yearly pay.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "roas-calculator",
    "label": "ROAS Calculator",
    "desc": "Return on ad spend.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "conversion-rate",
    "label": "Conversion Rate Calculator",
    "desc": "Conversions as a share of visitors.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "ctr-calculator",
    "label": "CTR Calculator",
    "desc": "Click-through rate from impressions and clicks.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "cpm-calculator",
    "label": "CPM Calculator",
    "desc": "Cost per thousand impressions.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "cpc-calculator",
    "label": "CPC Calculator",
    "desc": "Cost per click.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "invoice-hours",
    "label": "Timesheet to Invoice",
    "desc": "Turn hours × rate into an invoice.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "purchase-order",
    "label": "Purchase Order Generator",
    "desc": "Purchase orders to send to suppliers.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "proforma-invoice",
    "label": "Proforma Invoice",
    "desc": "A preliminary invoice for quotes and customs.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "credit-note",
    "label": "Credit Note",
    "desc": "Credit notes for refunds and invoice corrections.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "freelance-rate-calculator",
    "label": "Freelance Rate Calculator",
    "desc": "Hourly and day rate from your income goal, costs and tax.",
    "sectionId": "business-tools",
    "sectionLabel": "Business Documents",
    "color": "bg-amber-600",
    "studio": "BusinessSuiteStudio"
  },
  {
    "id": "social-image-maker",
    "label": "Social Image Maker",
    "desc": "Post images for every platform, photo, background, headline.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "social-image-resizer",
    "label": "Social Image Resizer",
    "desc": "Fit a photo to any platform size with safe areas.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "instagram-post-image",
    "label": "Instagram Post (1080×1080)",
    "desc": "Design crisp 1080×1080 square Instagram post graphics with gradients, custom text, and instant PNG/WebP export.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "instagram-story-image",
    "label": "Instagram Story (1080×1920)",
    "desc": "Stories and Reels covers with safe areas.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "x-post-image",
    "label": "X / Twitter Post Image (1600×900)",
    "desc": "In-feed images that don’t get cropped.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "x-header-image",
    "label": "X / Twitter Header (1500×500)",
    "desc": "Profile header with avatar overlap guide.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "linkedin-post-image",
    "label": "LinkedIn Post (1200×627)",
    "desc": "Feed images and article covers.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "linkedin-banner-image",
    "label": "LinkedIn Banner (1584×396)",
    "desc": "Profile background banner.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "youtube-thumbnail-image",
    "label": "YouTube Thumbnail (1280×720)",
    "desc": "Bold thumbnails with big readable text.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "youtube-banner-image",
    "label": "YouTube Banner (2560×1440)",
    "desc": "Channel art with the TV/desktop/mobile safe area.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "og-image-maker",
    "label": "Open Graph Image (1200×630)",
    "desc": "Link-preview images for websites and blogs.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "profile-picture-maker",
    "label": "Profile Picture Maker",
    "desc": "Square or round avatars from any photo.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "social-character-counter",
    "label": "Social Character Counter",
    "desc": "Live limits for X, Instagram, LinkedIn, TikTok, YouTube, SEO and SMS.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "caption-formatter",
    "label": "Caption Formatter",
    "desc": "Instagram-safe line breaks and tidy hashtags.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "line-break-formatter",
    "label": "Line Break Formatter",
    "desc": "Keep blank lines in Instagram and LinkedIn posts.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "hashtag-formatter",
    "label": "Hashtag Formatter",
    "desc": "Turn words into clean, unique #CamelCase hashtags.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "thread-splitter",
    "label": "Thread Splitter",
    "desc": "Split long text into numbered posts for X, Threads, Bluesky or Mastodon.",
    "sectionId": "social-tools",
    "sectionLabel": "Social Media Tools",
    "color": "bg-rose-500",
    "studio": "SocialMediaStudio"
  },
  {
    "id": "password-generator",
    "label": "Password Generator",
    "desc": "Strong random passwords with entropy estimate.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "passphrase-generator",
    "label": "Passphrase Generator",
    "desc": "Memorable multi-word passphrases.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "random-string",
    "label": "Random String Generator",
    "desc": "Random strings from any character set.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "secret-generator",
    "label": "Secret Key Generator",
    "desc": "256-bit keys as hex, Base64 or Base64URL.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "exif-viewer",
    "label": "EXIF Viewer",
    "desc": "See exactly what your photos reveal.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "exif-remover",
    "label": "EXIF Remover",
    "desc": "Remove location and camera data from photos.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "ImageMetadataColorStudio"
  },
  {
    "id": "text-redactor",
    "label": "Text Redactor",
    "desc": "Black out emails, phone numbers, cards and names.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "jwt-inspect",
    "label": "Token Inspector",
    "desc": "Check a JWT’s claims and expiry before using it.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "random-hex",
    "label": "Random Hex Generator",
    "desc": "Secure random hexadecimal strings.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "random-base64",
    "label": "Random Base64 / Key Generator",
    "desc": "Secure random bytes as hex, Base64 and Base64URL.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "pin-generator",
    "label": "PIN Generator",
    "desc": "Random numeric PINs.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "file-hash",
    "label": "File Hash / Checksum",
    "desc": "SHA-256, SHA-384, SHA-512 and SHA-1 of any file, verify downloads.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "encrypt-file",
    "label": "Encrypt File",
    "desc": "Lock any file with a password (AES-256-GCM).",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "decrypt-file",
    "label": "Decrypt File",
    "desc": "Open a .enc file encrypted with Encrypt File.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "encrypt-text",
    "label": "Encrypt Text",
    "desc": "Turn a message into password-protected Base64.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "decrypt-text",
    "label": "Decrypt Text",
    "desc": "Read a message encrypted with Encrypt Text.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "totp-generator",
    "label": "2FA Code Generator (TOTP)",
    "desc": "Live authenticator codes from a secret or otpauth:// link, plus setup QR codes.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "key-pair-generator",
    "label": "Key Pair Generator",
    "desc": "Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "ssh-key-generator",
    "label": "SSH Key Generator",
    "desc": "id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub.",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "rsa-key-generator",
    "label": "RSA Key Generator",
    "desc": "2048–4096-bit RSA keys in PEM (SPKI / PKCS#8).",
    "sectionId": "security-tools",
    "sectionLabel": "Privacy & Security",
    "color": "bg-emerald-700",
    "studio": "SecurityCryptoStudio"
  },
  {
    "id": "audio-inspector",
    "label": "Audio Inspector",
    "desc": "Format, duration, sample rate, tags and waveform.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-waveform",
    "label": "Waveform Viewer",
    "desc": "Render a waveform image for any audio file.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-trimmer",
    "label": "Audio Trimmer",
    "desc": "Cut a section of audio and save it as WAV.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "video-inspector",
    "label": "Video Metadata",
    "desc": "Duration, resolution and frame preview.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-frames",
    "label": "Video Frame Extractor",
    "desc": "Save frames at any time or interval as images.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-thumbnails",
    "label": "Video Thumbnails",
    "desc": "A grid of evenly spaced thumbnails from a video.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-to-gif",
    "label": "Video to GIF",
    "desc": "Turn a short clip into an animated GIF.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "gif-frames",
    "label": "GIF Frame Extractor",
    "desc": "Split an animated GIF into individual frames.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "audio-spectrogram",
    "label": "Audio Spectrogram",
    "desc": "See frequencies over time; find the dominant pitch.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "extract-audio",
    "label": "Extract Audio from Video",
    "desc": "Save a video’s soundtrack as WAV (trim and fade optional).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-volume",
    "label": "Change Audio Volume",
    "desc": "Make audio louder or quieter, with fades.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-fade",
    "label": "Audio Fade In / Out",
    "desc": "Add smooth fades to a clip.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "video-trim",
    "label": "Trim Video",
    "desc": "Cut a clip out of a video and save it (re-encoded in real time).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-crop",
    "label": "Crop Video",
    "desc": "Crop to 1:1, 9:16, 4:5 or 16:9.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-compress",
    "label": "Compress Video",
    "desc": "Smaller video by lowering resolution and bitrate.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-resize",
    "label": "Resize Video",
    "desc": "Scale a video down to any size.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "mute-video",
    "label": "Remove Audio from Video",
    "desc": "A silent copy of your video.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "gif-maker-media",
    "label": "Images to GIF",
    "desc": "Turn a set of images into an animated GIF.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "screen-recorder",
    "label": "Screen Recorder",
    "desc": "Record your screen, a window or a tab, with mic and system audio.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "webcam-recorder",
    "label": "Webcam Recorder",
    "desc": "Record video from your camera and microphone.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "voice-recorder",
    "label": "Voice Recorder",
    "desc": "Record audio from your microphone, save as WebM/M4A or WAV.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "webcam-photo",
    "label": "Webcam Photo",
    "desc": "Take photos with your camera, with a countdown.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "audio-speed",
    "label": "Change Audio Speed",
    "desc": "Speed up or slow down audio (pitch follows, like a tape).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-tempo",
    "label": "Change Tempo (Keep Pitch)",
    "desc": "Faster or slower audio without the chipmunk effect.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-pitch",
    "label": "Pitch Shifter",
    "desc": "Shift pitch up or down in semitones, keeping the length.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "reverse-audio",
    "label": "Reverse Audio",
    "desc": "Play a recording backwards.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "normalize-audio",
    "label": "Normalize Audio",
    "desc": "Raise the level so the loudest peak hits a target.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "remove-silence",
    "label": "Remove Silence",
    "desc": "Cut long pauses and trim silent starts and ends.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "stereo-to-mono",
    "label": "Stereo ↔ Mono",
    "desc": "Mix to mono, duplicate to stereo, swap or extract channels.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-converter",
    "label": "Audio to WAV Converter",
    "desc": "Convert MP3, M4A, Ogg, FLAC or video audio to WAV (16/24/32-bit, any sample rate).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "audio-joiner",
    "label": "Audio Joiner",
    "desc": "Merge several audio files into one, with gaps or crossfades.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "AudioToolsStudio"
  },
  {
    "id": "tone-generator",
    "label": "Tone Generator",
    "desc": "Sine, square, saw and triangle tones at any frequency.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "noise-generator",
    "label": "White / Pink / Brown Noise",
    "desc": "Noise for focus, sleep or acoustic testing.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "frequency-sweep",
    "label": "Frequency Sweep",
    "desc": "A tone gliding from low to high, test speakers and hearing.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "binaural-beats",
    "label": "Binaural Beats",
    "desc": "Slightly different tones in each ear (headphones).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "dtmf-generator",
    "label": "DTMF Tone Generator",
    "desc": "Telephone keypad tones for any number.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "metronome",
    "label": "Metronome",
    "desc": "Accurate clicks with accents, 30–260 BPM.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "ToneGeneratorStudio"
  },
  {
    "id": "video-rotate",
    "label": "Rotate / Flip Video",
    "desc": "Turn a sideways video upright or mirror it.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-speed",
    "label": "Change Video Speed",
    "desc": "Speed up or slow down a video (audio pitch is kept).",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  },
  {
    "id": "video-converter",
    "label": "Video Converter (WebM / MP4)",
    "desc": "Re-encode a video to WebM or MP4, whatever this browser can encode.",
    "sectionId": "media-tools",
    "sectionLabel": "Audio & Video",
    "color": "bg-purple-600",
    "studio": "VideoGifRecorderStudio"
  }
];
