# PNG to SVG Converter

A powerful, client-side web application that converts PNG images to scalable vector graphics (SVG) with real-time parameter adjustment and dual conversion modes.

![PNG to SVG Converter](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## 🌟 Features

- **Dual Conversion Modes**
  - **Direct Mode**: One-step conversion from PNG to SVG
  - **Two-Step Mode**: Preview black & white conversion before SVG generation
- **Real-Time Parameter Adjustment**
  - Threshold control for black/white separation
  - Color sampling for detail level
  - Path precision for coordinate accuracy
  - Corner and line threshold for shape detection
  - Blur radius for preprocessing
- **Interactive Preview**
  - Split-screen comparison (Original vs SVG)
  - Extended zoom controls from 10% to 2000%
  - Live zoom percentage display, reset to 100%, and fit-to-screen
  - Keyboard shortcuts: `+` zoom in, `-` zoom out, `0` reset
  - Modifier-assisted mouse wheel zoom in the preview area
  - Resizable preview panels
  - Live updates as you adjust parameters
- **Quick Presets**
  - High Detail - For complex images with gradients
  - Balanced - General purpose conversion
  - Simple/Logo - For clean, flat designs
  - Text/Document - Optimized for scanned text
- **User-Friendly Interface**
  - Drag & drop file upload
  - Responsive design (desktop, tablet, mobile)
  - Real-time file and SVG information
  - One-click SVG download

## 🚀 Quick Start

### Running the Application

1. **Clone or download** this repository to your local machine

2. **Open the application** in your web browser:
   - Simply open `index.html` in any modern web browser
   - Or use a local web server (recommended):

     ```bash
     # Using Python 3
     python -m http.server 8000

     # Using Node.js (http-server)
     npx http-server

     # Using PHP
     php -S localhost:8000
     ```

   - Then navigate to `http://localhost:8000`

3. **Start converting!** Upload a PNG image and adjust parameters to get the perfect SVG output

### Browser Requirements

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 📖 Usage Guide

### 1. Upload an Image

**Method 1: Drag & Drop**

- Drag a PNG, JPG, JPEG, or BMP file onto the upload area
- The file will be automatically loaded

**Method 2: File Picker**

- Click "Select File" button
- Choose your image from the file dialog
- Maximum file size: 10MB

### 2. Choose Conversion Mode

#### Direct Mode (Default)

- Converts PNG directly to SVG in one step
- Faster processing
- Best for most use cases
- Shows original image on left, SVG result on right

#### Two-Step Mode

- First converts to black & white preview
- Allows you to fine-tune the threshold
- Then converts to SVG
- Best when you need precise control over the black/white separation
- Shows B&W preview on left, SVG result on right

**To switch modes:** Toggle the switch in the "Conversion Mode" section

### 3. Adjust Parameters

#### Quick Presets (Recommended Starting Point)

Click any preset button to apply optimized settings:

- **High Detail** - Best for:
  - Complex images with gradients
  - Photographs
  - Detailed illustrations
  - Settings: High color sampling, low smoothing
- **Balanced** - Best for:
  - General purpose conversion
  - Mixed content
  - Most images
  - Settings: Moderate detail and smoothing
- **Simple/Logo** - Best for:
  - Logos and icons
  - Flat design graphics
  - Clean, simple shapes
  - Settings: Lower detail, higher smoothing
- **Text/Document** - Best for:
  - Scanned documents
  - Text-heavy images
  - Black and white documents
  - Settings: High threshold, optimized for text

#### Fine-Tune Parameters

**Threshold (0-255)**

- Controls the cutoff point for black vs white
- Lower values = more black
- Higher values = more white
- Default: 128 (middle gray)
- **Tip**: Adjust this first to get the right balance

**Color Sampling (1-16)**

- Number of colors to detect in the image
- Lower = simpler output, fewer paths
- Higher = more detail, more paths
- Default: 2 (black and white)
- **Tip**: Keep at 2 for pure black/white output

**Path Precision (0-10)**

- Decimal places for SVG coordinates
- Lower = smaller file size, less precise
- Higher = larger file size, more precise
- Default: 5
- **Tip**: Use 3-5 for most cases

**Corner Threshold (0-180°)**

- Angle for detecting sharp corners
- Lower = more corners detected
- Higher = smoother curves
- Default: 60°
- **Tip**: Lower for geometric shapes, higher for organic shapes

**Line Threshold (0-2)**

- Sensitivity for straight line detection
- Lower = more straight lines
- Higher = more curves
- Default: 1
- **Tip**: Lower for architectural drawings, higher for illustrations

**Blur Radius (0-5)**

- Preprocessing blur to reduce noise
- 0 = no blur
- Higher = more smoothing
- Default: 0
- **Tip**: Use 1-2 for noisy images

**Min Path Size (0-20 pixels)**

- Ignores tiny paths smaller than this size
- Lower = keeps more detail (more paths)
- Higher = cleaner output (fewer paths)
- Default: 8
- **Tip**: Increase to remove noise and small artifacts

**Line Thickness (-5 to +5)**

- Adjusts line width using morphological operations
- **Negative values (-5 to -1)**: Apply erosion to make lines thinner
- **0**: No adjustment (original line width)
- **Positive values (+1 to +5)**: Apply dilation to make lines thicker
- Default: 0
- **Tips**:
  - Use negative values (-1 to -3) to thin out thick or bold lines
  - Use positive values (+2 to +3) to fill in broken or very thin lines
  - Erosion is useful for cleaning up scanned images with thick lines
  - Dilation helps with faint or incomplete line art

### 4. Preview and Adjust

- **Left Panel**: Shows original image (or B&W in Two-Step mode)
- **Right Panel**: Shows SVG result
- **Zoom Controls**:
  - Use **−** and **+** to step through zoom levels from **10% to 2000%**
  - Use **100%** to instantly reset to actual size
  - Use **Fit** to scale the preview to the available panel width
  - Watch the live zoom indicator for precise inspection levels
- **Keyboard Shortcuts**:
  - Press **+** to zoom in
  - Press **-** to zoom out
  - Press **0** to reset to 100%
- **Mouse Wheel Zoom**:
  - Hold **Ctrl**, **Cmd**, or **Shift** while using the mouse wheel over a preview panel to zoom
- **Divider**: Drag the center divider to resize panels
- **Real-Time Updates**: Changes apply automatically (with 300ms debounce)

### 5. Download Your SVG

1. Review the SVG in the preview panel
2. Check the SVG information (paths, colors, file size)
3. Click the **"Download SVG"** button
4. The file will be saved with the same name as your original image

## 🎨 Tips for Best Results

### General Tips

1. **Start with a preset** - Choose the preset closest to your image type
2. **Adjust threshold first** - This has the biggest impact on the result
3. **Use Two-Step mode** - When you need precise control over black/white conversion
4. **Lower color sampling** - For simpler, cleaner SVG output
5. **Increase blur** - For noisy or grainy images

### Image-Specific Tips

**For Logos and Icons:**

- Use "Simple/Logo" preset
- Keep color sampling low (2-4)
- Increase smoothing for cleaner curves
- Use higher corner threshold

**For Photographs:**

- Use "High Detail" preset
- Increase color sampling (8-16)
- Lower smoothing to preserve detail
- Adjust threshold carefully

**For Text/Documents:**

- Use "Text/Document" preset
- Increase threshold (180-220)
- Keep blur at 0
- Lower corner threshold for sharp text

**For Line Art:**

- Use "Balanced" preset
- Moderate color sampling (4-8)
- Adjust line threshold for straight lines
- Fine-tune corner threshold
- Use negative Line Thickness (-1 to -2) if lines are too thick
- Use positive Line Thickness (+1 to +2) if lines are too thin or broken

### Optimization Tips

- **Reduce file size**: Lower path precision, increase smoothing
- **Increase quality**: Higher path precision, lower smoothing
- **Remove noise**: Increase blur radius slightly
- **Sharper edges**: Keep blur at 0, lower corner threshold
- **Thin thick lines**: Use negative Line Thickness values (erosion)
- **Thicken thin lines**: Use positive Line Thickness values (dilation)
- **Fix broken lines**: Use positive Line Thickness (+2 to +3)
- **Clean up bold scans**: Use negative Line Thickness (-1 to -2)

## 🛠️ Technical Details

### Technologies Used

- **HTML5** - Structure and Canvas API
- **CSS3** - Styling with Grid and Flexbox
- **Vanilla JavaScript (ES6+)** - Application logic
- **ImageTracerJS** - Bitmap to vector tracing library

### File Structure

```
png2svg/
├── index.html              # Main HTML file
├── styles.css              # Application styles
├── app.js                  # Application logic
├── README.md               # This file
├── TECHNICAL_PLAN.md       # Technical documentation
└── output-smallpngtools.png # Sample image
```

### Browser Compatibility

The application uses modern web APIs:

- Canvas API for image processing
- File API for file handling
- ES6+ JavaScript features

All features are supported in modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+).

### Performance

- **Small images** (< 500KB): < 1 second
- **Medium images** (500KB - 2MB): < 3 seconds
- **Large images** (> 2MB): < 10 seconds
- **Parameter updates**: < 500ms (with debouncing)

### Privacy

- **100% client-side processing** - No data is sent to any server
- **No tracking or analytics** - Your images stay on your device
- **No storage** - Images are processed in memory only

## 🐛 Troubleshooting

### Image won't upload

- **Check file type**: Only PNG, JPG, JPEG, and BMP are supported
- **Check file size**: Maximum 10MB
- **Try a different browser**: Ensure you're using a modern browser

### SVG looks wrong

- **Adjust threshold**: This is the most common issue
- **Try a different preset**: Start with "Balanced"
- **Check original image**: Very low resolution images may not convert well
- **Use Two-Step mode**: For better control over the conversion

### SVG file is too large

- **Lower path precision**: Reduce from 5 to 3
- **Increase smoothing**: Higher values create simpler paths
- **Lower color sampling**: Fewer colors = fewer paths
- **Increase blur**: Reduces noise and complexity

### Conversion is slow

- **Reduce image size**: Resize large images before uploading
- **Lower color sampling**: Fewer colors = faster processing
- **Close other tabs**: Free up browser resources

### Preview is not updating

- **Wait a moment**: Changes are debounced (300ms delay)
- **Check browser console**: Look for error messages (F12)
- **Refresh the page**: Reload and try again

### Zoom controls are not responding

- **Use the preview controls**: Click **−**, **+**, **100%**, or **Fit**
- **Check keyboard focus**: Keyboard shortcuts are disabled while typing in inputs
- **Use a modifier for wheel zoom**: Hold **Ctrl**, **Cmd**, or **Shift** while scrolling in the preview
- **Reset zoom**: Press **0** or click **100%** if the preview feels lost at high magnification

## 📝 Known Limitations

- Maximum image size: 10MB
- Maximum canvas size: 4096x4096 pixels (browser limitation)
- Very complex images may produce large SVG files
- Color images are converted to black and white only
- Processing happens in the main thread (may freeze UI briefly for large images)

## 🙏 Credits

This application is powered by:

- **[ImageTracerJS](https://github.com/jankovicsandras/imagetracerjs)** by András Jankovics - Excellent bitmap tracing library

## 📄 License

MIT License - Feel free to use, modify, and distribute this application.

## 🤝 Contributing

Contributions are welcome! Feel free to:

- Report bugs
- Suggest features
- Submit pull requests
- Improve documentation

## 📧 Support

If you encounter any issues or have questions:

1. Check the Troubleshooting section above
2. Review the Tips for Best Results
3. Check the browser console for error messages (F12)

---

**Made with ❤️ using vanilla JavaScript and ImageTracerJS**

_Version 1.0.0 - June 2026_
