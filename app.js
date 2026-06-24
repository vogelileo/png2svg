/**
 * PNG to SVG Converter Application
 *
 * Architecture:
 * - FileHandler: Manages file upload and validation
 * - ImageProcessor: Handles image loading and canvas operations
 * - SVGConverter: Manages SVG conversion using ImageTracerJS
 * - UIController: Controls UI state and user interactions
 * - PreviewManager: Manages preview display and zoom
 *
 * This file sets up the foundation with event listeners and state management.
 * Actual conversion logic will be implemented in the next phase.
 */

// ===================================
// Application State
// ===================================

const AppState = {
  currentFile: null,
  currentImage: null,
  currentSVG: null,
  conversionMode: 'direct', // 'direct' or 'twoStep'
  parameters: {
    threshold: 128,
    colorSampling: 2,
    pathPrecision: 5,
    cornerThreshold: 60,
    lineThreshold: 1,
    blurRadius: 0,
    pathOmit: 8, // Minimum path size in pixels
    strokeWidth: 0, // Line width adjustment: negative = thinner, positive = thicker
  },
  isProcessing: false,
  zoom: 1,
  zoomMin: 0.1,
  zoomMax: 20,
};

// ===================================
// Preset Configurations
// ===================================

const Presets = {
  highDetail: {
    name: 'High Detail',
    threshold: 128,
    colorSampling: 16,
    pathPrecision: 8,
    cornerThreshold: 45,
    lineThreshold: 0.5,
    blurRadius: 0,
    pathOmit: 4,
    strokeWidth: 0,
  },
  balanced: {
    name: 'Balanced',
    threshold: 128,
    colorSampling: 8,
    pathPrecision: 5,
    cornerThreshold: 60,
    lineThreshold: 1,
    blurRadius: 1,
    pathOmit: 8,
    strokeWidth: 0,
  },
  simple: {
    name: 'Simple/Logo',
    threshold: 128,
    colorSampling: 4,
    pathPrecision: 3,
    cornerThreshold: 75,
    lineThreshold: 1.5,
    blurRadius: 2,
    pathOmit: 12,
    strokeWidth: 0,
  },
  text: {
    name: 'Text/Document',
    threshold: 180,
    colorSampling: 2,
    pathPrecision: 5,
    cornerThreshold: 90,
    lineThreshold: 1,
    blurRadius: 0,
    pathOmit: 6,
    strokeWidth: 1, // Keep at 1 for text to thicken thin scanned text
  },
};

// ===================================
// FileHandler Module
// ===================================

const FileHandler = {
  /**
   * Initialize file upload handlers
   */
  init() {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const selectFileBtn = document.getElementById('selectFileBtn');

    // Click to select file
    selectFileBtn.addEventListener('click', () => {
      fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        this.handleFile(file);
      }
    });

    // Drag and drop events
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('drag-over');

      const file = e.dataTransfer.files[0];
      if (file) {
        this.handleFile(file);
      }
    });

    // Click on upload area to select file
    uploadArea.addEventListener('click', (e) => {
      if (e.target === uploadArea || e.target.closest('.upload-area')) {
        fileInput.click();
      }
    });
  },

  /**
   * Validate and process uploaded file
   */
  handleFile(file) {
    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/bmp'];
    if (!validTypes.includes(file.type)) {
      UIController.showError(
        'Please upload a valid image file (PNG, JPG, JPEG, or BMP)',
      );
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      UIController.showError('File size must be less than 10MB');
      return;
    }

    // Store file and load image
    AppState.currentFile = file;
    ImageProcessor.loadImage(file);

    // Update UI
    UIController.showWorkspace();
    UIController.updateFileInfo(file);
  },
};

// ===================================
// ImageProcessor Module
// ===================================

const ImageProcessor = {
  /**
   * Load image from file
   */
  loadImage(file) {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        AppState.currentImage = img;
        this.displayOriginal(img);

        // Trigger initial conversion
        SVGConverter.convert();
      };

      img.onerror = () => {
        UIController.showError('Failed to load image');
      };

      img.src = e.target.result;
    };

    reader.onerror = () => {
      UIController.showError('Failed to read file');
    };

    reader.readAsDataURL(file);
  },

  /**
   * Display original image on canvas
   */
  displayOriginal(img) {
    const canvas = document.getElementById('originalCanvas');
    const ctx = canvas.getContext('2d');

    // Set canvas size to match image
    canvas.width = img.width;
    canvas.height = img.height;

    // Draw image
    ctx.drawImage(img, 0, 0);

    // Update dimensions info
    UIController.updateDimensions(img.width, img.height);
  },

  /**
   * Get image data for processing
   */
  getImageData() {
    const canvas = document.getElementById('originalCanvas');
    const ctx = canvas.getContext('2d');
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  },

  /**
   * Apply threshold to convert image to black and white
   * Returns a canvas with the thresholded image
   */
  applyThreshold() {
    try {
      if (!AppState.currentImage) {
        throw new Error('No image loaded');
      }

      // Create a temporary canvas for processing
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      // Set canvas size to match image
      canvas.width = AppState.currentImage.width;
      canvas.height = AppState.currentImage.height;

      // Draw the original image
      ctx.drawImage(AppState.currentImage, 0, 0);

      // Get image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // Apply threshold to each pixel
      const threshold = AppState.parameters.threshold;

      for (let i = 0; i < data.length; i += 4) {
        // Calculate grayscale value using luminance formula
        const gray =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

        // Apply threshold: convert to pure black or white
        const bw = gray >= threshold ? 255 : 0;

        data[i] = bw; // Red
        data[i + 1] = bw; // Green
        data[i + 2] = bw; // Blue
        // Alpha channel (i + 3) remains unchanged
      }

      this.normalizeStrokeThickness(imageData);

      // Apply morphological operations based on strokeWidth
      if (AppState.parameters.strokeWidth > 0) {
        // Positive values: apply dilation to thicken lines
        this.applyDilation(imageData, AppState.parameters.strokeWidth);
      } else if (AppState.parameters.strokeWidth < 0) {
        // Negative values: apply erosion to thin lines
        this.applyErosion(imageData, Math.abs(AppState.parameters.strokeWidth));
      }
      // If strokeWidth === 0, no morphological operation is applied

      this.smoothBinaryImage(imageData);

      // Put the processed image data back
      ctx.putImageData(imageData, 0, 0);

      return canvas;
    } catch (error) {
      console.error('Error applying threshold:', error);
      UIController.showError('Failed to apply threshold: ' + error.message);
      return null;
    }
  },

  /**
   * Normalize local stroke thickness using a light morphological closing/opening pass.
   * This reduces abrupt width changes while preserving the overall silhouette.
   */
  normalizeStrokeThickness(imageData) {
    const normalizationPasses = Math.max(
      1,
      Math.min(2, Math.round(Math.abs(AppState.parameters.strokeWidth)) || 1),
    );

    this.applyDilation(imageData, normalizationPasses);
    this.applyErosion(imageData, normalizationPasses);
    this.applyErosion(imageData, 1);
    this.applyDilation(imageData, 1);
  },

  /**
   * Smooth binary raster edges before tracing to reduce wobble in the traced paths.
   */
  smoothBinaryImage(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const tempData = new Uint8ClampedArray(data);
    const radius = 1;
    const threshold = 4;

    for (let y = radius; y < height - radius; y++) {
      for (let x = radius; x < width - radius; x++) {
        const idx = (y * width + x) * 4;
        let blackNeighbors = 0;

        for (let ny = -radius; ny <= radius; ny++) {
          for (let nx = -radius; nx <= radius; nx++) {
            if (nx === 0 && ny === 0) {
              continue;
            }

            const neighborIdx = ((y + ny) * width + (x + nx)) * 4;
            if (tempData[neighborIdx] === 0) {
              blackNeighbors++;
            }
          }
        }

        if (tempData[idx] === 0 && blackNeighbors <= 2) {
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
        } else if (tempData[idx] === 255 && blackNeighbors >= threshold) {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
        }
      }
    }
  },

  /**
   * Apply morphological dilation to thicken lines
   * Helps fill in thin or broken lines
   */
  applyDilation(imageData, iterations) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    for (let iter = 0; iter < iterations; iter++) {
      // Create a copy of the current state
      const tempData = new Uint8ClampedArray(data);

      // Apply dilation
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = (y * width + x) * 4;

          // If current pixel is black, check neighbors
          if (tempData[idx] === 0) {
            // Check 8-connected neighbors
            const neighbors = [
              tempData[((y - 1) * width + (x - 1)) * 4], // top-left
              tempData[((y - 1) * width + x) * 4], // top
              tempData[((y - 1) * width + (x + 1)) * 4], // top-right
              tempData[(y * width + (x - 1)) * 4], // left
              tempData[(y * width + (x + 1)) * 4], // right
              tempData[((y + 1) * width + (x - 1)) * 4], // bottom-left
              tempData[((y + 1) * width + x) * 4], // bottom
              tempData[((y + 1) * width + (x + 1)) * 4], // bottom-right
            ];

            // If any neighbor is black, make this pixel black
            const hasBlackNeighbor = neighbors.some((n) => n === 0);
            if (hasBlackNeighbor) {
              data[idx] = 0; // Red
              data[idx + 1] = 0; // Green
              data[idx + 2] = 0; // Blue
            }
          }
        }
      }
    }
  },

  /**
   * Apply morphological erosion to thin lines
   * Opposite of dilation - removes pixels from boundaries
   */
  applyErosion(imageData, iterations) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    for (let iter = 0; iter < iterations; iter++) {
      // Create a copy of the current state
      const tempData = new Uint8ClampedArray(data);

      // Apply erosion
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = (y * width + x) * 4;

          // If current pixel is white, check neighbors
          if (tempData[idx] === 255) {
            // Check 8-connected neighbors
            const neighbors = [
              tempData[((y - 1) * width + (x - 1)) * 4], // top-left
              tempData[((y - 1) * width + x) * 4], // top
              tempData[((y - 1) * width + (x + 1)) * 4], // top-right
              tempData[(y * width + (x - 1)) * 4], // left
              tempData[(y * width + (x + 1)) * 4], // right
              tempData[((y + 1) * width + (x - 1)) * 4], // bottom-left
              tempData[((y + 1) * width + x) * 4], // bottom
              tempData[((y + 1) * width + (x + 1)) * 4], // bottom-right
            ];

            // If any neighbor is white, make this pixel white
            const hasWhiteNeighbor = neighbors.some((n) => n === 255);
            if (hasWhiteNeighbor) {
              data[idx] = 255; // Red
              data[idx + 1] = 255; // Green
              data[idx + 2] = 255; // Blue
            }
          }
        }
      }
    }
  },

  /**
   * Display thresholded image on the original canvas
   * Used in Two-Step mode to show the B&W preview
   */
  displayThresholded(canvas) {
    if (!canvas) return;

    const displayCanvas = document.getElementById('originalCanvas');
    const ctx = displayCanvas.getContext('2d');

    // Set canvas size
    displayCanvas.width = canvas.width;
    displayCanvas.height = canvas.height;

    // Draw the thresholded image
    ctx.drawImage(canvas, 0, 0);
  },
};

// ===================================
// SVGConverter Module
// ===================================

const SVGConverter = {
  conversionTimeout: null,

  /**
   * Convert current image to SVG
   * This is a placeholder - actual conversion logic will be implemented next
   */
  convert() {
    if (!AppState.currentImage || AppState.isProcessing) {
      return;
    }

    // Clear any pending conversion
    if (this.conversionTimeout) {
      clearTimeout(this.conversionTimeout);
    }

    // Debounce conversion (300ms)
    this.conversionTimeout = setTimeout(() => {
      this.performConversion();
    }, 300);
  },

  /**
   * Perform the actual conversion
   * Handles both Direct and Two-Step modes
   */
  performConversion() {
    try {
      if (!AppState.currentImage) {
        throw new Error('No image loaded');
      }

      AppState.isProcessing = true;
      UIController.setProcessingState(true);
      UIController.updateStatus('Converting to SVG...');

      // Use setTimeout to allow UI to update before heavy processing
      setTimeout(() => {
        try {
          if (AppState.conversionMode === 'twoStep') {
            this.convertTwoStep();
          } else {
            this.convertDirect();
          }
        } catch (error) {
          console.error('Conversion error:', error);
          UIController.showError('Conversion failed: ' + error.message);
          AppState.isProcessing = false;
          UIController.setProcessingState(false);
          UIController.updateStatus('Conversion failed');
        }
      }, 50);
    } catch (error) {
      console.error('Error starting conversion:', error);
      UIController.showError('Failed to start conversion: ' + error.message);
      AppState.isProcessing = false;
      UIController.setProcessingState(false);
    }
  },

  /**
   * Convert using Direct mode
   * Applies threshold and converts to SVG in one pipeline
   */
  convertDirect() {
    try {
      // Apply threshold to get B&W image
      const thresholdedCanvas = ImageProcessor.applyThreshold();
      if (!thresholdedCanvas) {
        throw new Error('Failed to apply threshold');
      }

      // Convert the thresholded canvas to SVG
      this.convertCanvasToSVG(thresholdedCanvas);
    } catch (error) {
      throw new Error('Direct conversion failed: ' + error.message);
    }
  },

  /**
   * Convert using Two-Step mode
   * First shows the B&W preview, then converts to SVG
   */
  convertTwoStep() {
    try {
      // Apply threshold and display the B&W result
      const thresholdedCanvas = ImageProcessor.applyThreshold();
      if (!thresholdedCanvas) {
        throw new Error('Failed to apply threshold');
      }

      // Display the thresholded image in the original canvas
      ImageProcessor.displayThresholded(thresholdedCanvas);

      // Convert the thresholded canvas to SVG
      this.convertCanvasToSVG(thresholdedCanvas);
    } catch (error) {
      throw new Error('Two-step conversion failed: ' + error.message);
    }
  },

  /**
   * Convert a canvas to SVG using ImageTracerJS
   */
  convertCanvasToSVG(canvas) {
    try {
      // Get ImageTracer options
      const options = this.getTracerOptions();

      // Force black and white output
      options.numberofcolors = 2;

      // Convert canvas to data URL for ImageTracer
      const dataURL = canvas.toDataURL('image/png');

      // Convert to SVG using ImageTracer
      ImageTracer.imageToSVG(
        dataURL,
        (svgString) => {
          try {
            const optimizedSVG = this.optimizeSVGPaths(svgString);

            // Store the SVG result
            AppState.currentSVG = optimizedSVG;

            // Display the SVG
            PreviewManager.displaySVG(optimizedSVG);

            // Update SVG info
            this.updateSVGInfo(optimizedSVG);

            // Update status
            AppState.isProcessing = false;
            UIController.setProcessingState(false);
            UIController.updateStatus('Conversion complete');

            console.log('SVG conversion successful');
          } catch (error) {
            console.error('Error processing SVG result:', error);
            UIController.showError('Failed to process SVG: ' + error.message);
            AppState.isProcessing = false;
            UIController.setProcessingState(false);
          }
        },
        options,
      );
    } catch (error) {
      throw new Error('SVG conversion failed: ' + error.message);
    }
  },

  optimizeSVGPaths(svgString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');
    const svgElement = doc.querySelector('svg');

    if (!svgElement) {
      return svgString;
    }

    const pathElements = Array.from(svgElement.querySelectorAll('path'));

    pathElements.forEach((pathElement) => {
      const pathData = pathElement.getAttribute('d');
      if (!pathData) {
        return;
      }

      const points = this.extractPathPoints(pathData);
      if (points.length < 3) {
        return;
      }

      const simplifiedPoints = this.douglasPeucker(points, 0.75);
      const smoothedPoints = this.applyMovingAverageSmoothing(
        simplifiedPoints,
        2,
      );
      const curvedPath = this.pointsToCatmullRomBezier(smoothedPoints);

      if (curvedPath) {
        pathElement.setAttribute('d', curvedPath);
      }

      if (pathElement.hasAttribute('stroke-width')) {
        pathElement.setAttribute(
          'stroke-width',
          this.normalizeSVGStrokeWidth(
            pathElement.getAttribute('stroke-width'),
          ),
        );
      }
    });

    return new XMLSerializer().serializeToString(doc);
  },

  extractPathPoints(pathData) {
    const tokens = pathData.match(/[MLZmlz]|-?\d*\.?\d+/g) || [];
    const points = [];
    let command = null;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (/^[MLZmlz]$/.test(token)) {
        command = token.toUpperCase();
        if (command === 'Z') {
          break;
        }
        continue;
      }

      if ((command === 'M' || command === 'L') && i + 1 < tokens.length) {
        const x = parseFloat(token);
        const y = parseFloat(tokens[++i]);
        if (!Number.isNaN(x) && !Number.isNaN(y)) {
          points.push({ x, y });
        }
      }
    }

    return points;
  },

  douglasPeucker(points, epsilon) {
    if (points.length <= 2) {
      return points.slice();
    }

    let maxDistance = 0;
    let index = 0;
    const start = points[0];
    const end = points[points.length - 1];

    for (let i = 1; i < points.length - 1; i++) {
      const distance = this.perpendicularDistance(points[i], start, end);
      if (distance > maxDistance) {
        index = i;
        maxDistance = distance;
      }
    }

    if (maxDistance <= epsilon) {
      return [start, end];
    }

    const left = this.douglasPeucker(points.slice(0, index + 1), epsilon);
    const right = this.douglasPeucker(points.slice(index), epsilon);

    return left.slice(0, -1).concat(right);
  },

  perpendicularDistance(point, lineStart, lineEnd) {
    const dx = lineEnd.x - lineStart.x;
    const dy = lineEnd.y - lineStart.y;

    if (dx === 0 && dy === 0) {
      return Math.hypot(point.x - lineStart.x, point.y - lineStart.y);
    }

    return (
      Math.abs(
        dy * point.x -
          dx * point.y +
          lineEnd.x * lineStart.y -
          lineEnd.y * lineStart.x,
      ) / Math.hypot(dx, dy)
    );
  },

  applyMovingAverageSmoothing(points, radius) {
    return points.map((point, index) => {
      let sumX = 0;
      let sumY = 0;
      let count = 0;

      for (
        let neighborIndex = Math.max(0, index - radius);
        neighborIndex <= Math.min(points.length - 1, index + radius);
        neighborIndex++
      ) {
        sumX += points[neighborIndex].x;
        sumY += points[neighborIndex].y;
        count++;
      }

      return {
        x: sumX / count,
        y: sumY / count,
      };
    });
  },

  pointsToCatmullRomBezier(points) {
    if (points.length < 2) {
      return '';
    }

    let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }

    return path;
  },

  normalizeSVGStrokeWidth(strokeWidth) {
    const numericWidth = parseFloat(strokeWidth);
    if (Number.isNaN(numericWidth)) {
      return strokeWidth;
    }

    return Math.max(1, Math.round(numericWidth * 100) / 100).toString();
  },

  /**
   * Update SVG information in the UI
   */
  updateSVGInfo(svgString) {
    try {
      // Count paths in the SVG
      const pathMatches = svgString.match(/<path/g);
      const pathCount = pathMatches ? pathMatches.length : 0;

      // Get SVG size in bytes
      const svgSize = new Blob([svgString]).size;

      // Color count is always 2 for black and white
      const colorCount = 2;

      // Update UI
      UIController.updateSVGInfo(pathCount, colorCount, svgSize);
    } catch (error) {
      console.error('Error updating SVG info:', error);
    }
  },

  /**
   * Get ImageTracerJS options from current parameters
   */
  getTracerOptions() {
    const params = AppState.parameters;

    return {
      ltres: Math.max(0.25, params.lineThreshold * 0.75),
      qtres: Math.max(5, params.cornerThreshold * 0.85),
      pathomit: params.pathOmit,
      colorsampling: params.colorSampling,
      numberofcolors: params.colorSampling,
      mincolorratio: 0.02,
      colorquantcycles: 3,
      scale: 1,
      roundcoords: Math.max(1, params.pathPrecision + 1),
      lcpr: 0,
      qcpr: 0,
      desc: false,
      viewbox: true, // Enable viewBox for proper scaling
      blurradius: Math.max(params.blurRadius, 1),
      blurdelta: 20,
      strokewidth: 0,
    };
  },
};

// ===================================
// UIController Module
// ===================================

const UIController = {
  /**
   * Initialize UI event listeners
   */
  init() {
    this.initParameterControls();
    this.initPresetButtons();
    this.initModeToggle();
    this.initActionButtons();
    this.initZoomControls();
  },

  /**
   * Initialize parameter control sliders
   */
  initParameterControls() {
    const parameters = [
      { id: 'threshold', key: 'threshold' },
      { id: 'colorSampling', key: 'colorSampling' },
      { id: 'pathPrecision', key: 'pathPrecision' },
      { id: 'cornerThreshold', key: 'cornerThreshold' },
      { id: 'lineThreshold', key: 'lineThreshold' },
      { id: 'blurRadius', key: 'blurRadius' },
      { id: 'pathOmit', key: 'pathOmit' },
      { id: 'strokeWidth', key: 'strokeWidth' },
    ];

    parameters.forEach((param) => {
      const slider = document.getElementById(param.id);
      const valueDisplay = document.getElementById(`${param.id}Value`);

      slider.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value);
        AppState.parameters[param.key] = value;
        valueDisplay.textContent = value;

        // Trigger conversion with debouncing
        SVGConverter.convert();
      });
    });
  },

  /**
   * Initialize preset buttons
   */
  initPresetButtons() {
    const presetButtons = document.querySelectorAll('.btn-preset');

    presetButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const presetName = button.dataset.preset;
        this.applyPreset(presetName);

        // Update active state
        presetButtons.forEach((btn) => btn.classList.remove('active'));
        button.classList.add('active');
      });
    });
  },

  /**
   * Apply a preset configuration
   */
  applyPreset(presetName) {
    const preset = Presets[presetName];
    if (!preset) return;

    // Update parameters
    AppState.parameters = { ...preset };

    // Update UI controls
    document.getElementById('threshold').value = preset.threshold;
    document.getElementById('thresholdValue').textContent = preset.threshold;

    document.getElementById('colorSampling').value = preset.colorSampling;
    document.getElementById('colorSamplingValue').textContent =
      preset.colorSampling;

    document.getElementById('pathPrecision').value = preset.pathPrecision;
    document.getElementById('pathPrecisionValue').textContent =
      preset.pathPrecision;

    document.getElementById('cornerThreshold').value = preset.cornerThreshold;
    document.getElementById('cornerThresholdValue').textContent =
      preset.cornerThreshold;

    document.getElementById('lineThreshold').value = preset.lineThreshold;
    document.getElementById('lineThresholdValue').textContent =
      preset.lineThreshold;

    document.getElementById('blurRadius').value = preset.blurRadius;
    document.getElementById('blurRadiusValue').textContent = preset.blurRadius;

    document.getElementById('pathOmit').value = preset.pathOmit;
    document.getElementById('pathOmitValue').textContent = preset.pathOmit;

    document.getElementById('strokeWidth').value = preset.strokeWidth;
    document.getElementById('strokeWidthValue').textContent =
      preset.strokeWidth;

    // Trigger conversion
    SVGConverter.convert();

    this.updateStatus(`Applied ${preset.name} preset`);
  },

  /**
   * Initialize mode toggle
   */
  initModeToggle() {
    const modeToggle = document.getElementById('modeToggle');
    const modeDescription = document.getElementById('modeDescription');

    modeToggle.addEventListener('change', (e) => {
      AppState.conversionMode = e.target.checked ? 'twoStep' : 'direct';
      modeDescription.textContent = e.target.checked
        ? 'Two-Step Mode'
        : 'Direct Mode';

      // Trigger conversion with new mode
      SVGConverter.convert();
    });
  },

  /**
   * Initialize action buttons
   */
  initActionButtons() {
    // Reset button
    document.getElementById('resetBtn').addEventListener('click', () => {
      this.applyPreset('balanced');
      document.querySelectorAll('.btn-preset').forEach((btn) => {
        btn.classList.remove('active');
      });
    });

    // New image button
    document.getElementById('newImageBtn').addEventListener('click', () => {
      this.hideWorkspace();
      AppState.currentFile = null;
      AppState.currentImage = null;
      AppState.currentSVG = null;
      document.getElementById('fileInput').value = '';
    });

    // Download button
    document.getElementById('downloadBtn').addEventListener('click', () => {
      this.downloadSVG();
    });
  },

  /**
   * Initialize zoom controls
   */
  initZoomControls() {
    document.getElementById('zoomInBtn').addEventListener('click', () => {
      PreviewManager.zoomIn();
    });

    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      PreviewManager.zoomOut();
    });

    document.getElementById('resetZoomBtn').addEventListener('click', () => {
      PreviewManager.resetZoom();
    });

    document.getElementById('fitZoomBtn').addEventListener('click', () => {
      PreviewManager.fitToScreen();
    });

    document.addEventListener('keydown', (event) => {
      const activeTag = document.activeElement?.tagName;
      const isTypingTarget =
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        document.activeElement?.isContentEditable;

      if (isTypingTarget) {
        return;
      }

      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        PreviewManager.zoomIn();
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        PreviewManager.zoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        PreviewManager.resetZoom();
      }
    });
  },

  /**
   * Show workspace and hide upload section
   */
  showWorkspace() {
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('workspace').style.display = 'grid';
  },

  /**
   * Hide workspace and show upload section
   */
  hideWorkspace() {
    document.getElementById('uploadSection').style.display = 'block';
    document.getElementById('workspace').style.display = 'none';
  },

  /**
   * Update file information display
   */
  updateFileInfo(file) {
    document.getElementById('infoFilename').textContent = file.name;
    document.getElementById('infoFileSize').textContent = this.formatFileSize(
      file.size,
    );
  },

  /**
   * Update image dimensions display
   */
  updateDimensions(width, height) {
    document.getElementById('infoDimensions').textContent =
      `${width} × ${height}px`;
  },

  /**
   * Update SVG information display
   */
  updateSVGInfo(pathCount, colorCount, svgSize) {
    document.getElementById('infoPathCount').textContent = pathCount;
    document.getElementById('infoColorCount').textContent = colorCount;
    document.getElementById('infoSvgSize').textContent =
      this.formatFileSize(svgSize);
  },

  /**
   * Set processing state
   */
  setProcessingState(isProcessing) {
    const statusBar = document.getElementById('statusBar');
    const progressBar = document.getElementById('progressBar');
    const downloadBtn = document.getElementById('downloadBtn');

    if (isProcessing) {
      this.updateStatus('Converting...');
      progressBar.style.display = 'block';
      downloadBtn.disabled = true;
    } else {
      progressBar.style.display = 'none';
      downloadBtn.disabled = false;
    }
  },

  /**
   * Update status message
   */
  updateStatus(message) {
    document.getElementById('statusText').textContent = message;
  },

  /**
   * Show error message
   */
  showError(message) {
    alert(message); // Simple alert for now, can be enhanced with custom modal
    console.error(message);
  },

  /**
   * Download SVG file
   */
  downloadSVG() {
    try {
      if (!AppState.currentSVG) {
        this.showError('No SVG to download');
        return;
      }

      // Create a blob from the SVG string
      const blob = new Blob([AppState.currentSVG], { type: 'image/svg+xml' });

      // Create a download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      // Generate filename from original file or use default
      const originalName = AppState.currentFile
        ? AppState.currentFile.name.replace(/\.[^/.]+$/, '')
        : 'converted';
      link.download = `${originalName}.svg`;

      link.href = url;

      // Trigger download
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      this.updateStatus('SVG downloaded successfully');
      console.log('SVG downloaded:', link.download);
    } catch (error) {
      console.error('Error downloading SVG:', error);
      this.showError('Failed to download SVG: ' + error.message);
    }
  },

  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  },
};

// ===================================
// PreviewManager Module
// ===================================

const PreviewManager = {
  zoomSteps: [
    0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20,
  ],

  /**
   * Initialize preview functionality
   */
  init() {
    this.initSplitView();
    this.initWheelZoom();
    this.updateZoomDisplay();
  },

  /**
   * Initialize split view divider
   */
  initSplitView() {
    const divider = document.getElementById('previewDivider');
    const splitPreview = divider.parentElement;
    let isDragging = false;

    divider.addEventListener('mousedown', (e) => {
      isDragging = true;
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      const rect = splitPreview.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = (x / rect.width) * 100;

      if (percentage > 20 && percentage < 80) {
        const originalPane = splitPreview.querySelector('.original-pane');
        const svgPane = splitPreview.querySelector('.svg-pane');

        originalPane.style.flex = `0 0 ${percentage}%`;
        svgPane.style.flex = `0 0 ${100 - percentage}%`;
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  },

  /**
   * Initialize mouse wheel zoom support
   */
  initWheelZoom() {
    const previewContents = document.querySelectorAll('.preview-content');

    previewContents.forEach((previewContent) => {
      previewContent.addEventListener(
        'wheel',
        (event) => {
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
            return;
          }

          event.preventDefault();

          if (event.deltaY < 0) {
            this.zoomIn();
          } else {
            this.zoomOut();
          }
        },
        { passive: false },
      );
    });
  },

  /**
   * Get the next zoom step in the requested direction
   */
  getNextZoom(direction) {
    const currentZoom = AppState.zoom;
    const steps = this.zoomSteps;

    if (direction > 0) {
      return (
        steps.find((step) => step > currentZoom + 0.001) ?? AppState.zoomMax
      );
    }

    const reversedSteps = [...steps].reverse();
    return (
      reversedSteps.find((step) => step < currentZoom - 0.001) ??
      AppState.zoomMin
    );
  },

  /**
   * Set zoom level within allowed bounds
   */
  setZoom(zoomLevel) {
    AppState.zoom = Math.min(
      AppState.zoomMax,
      Math.max(AppState.zoomMin, zoomLevel),
    );
    this.applyZoom();
  },

  /**
   * Zoom in preview
   */
  zoomIn() {
    this.setZoom(this.getNextZoom(1));
  },

  /**
   * Zoom out preview
   */
  zoomOut() {
    this.setZoom(this.getNextZoom(-1));
  },

  /**
   * Reset zoom to 100%
   */
  resetZoom() {
    this.setZoom(1);
  },

  /**
   * Fit preview content to available panel width
   */
  fitToScreen() {
    const originalPreview = document.getElementById('originalPreview');
    const canvas = document.getElementById('originalCanvas');

    if (!canvas || !canvas.width || !canvas.height) {
      this.resetZoom();
      return;
    }

    const availableWidth = Math.max(originalPreview.clientWidth - 32, 1);
    const fitZoom = availableWidth / canvas.width;
    this.setZoom(fitZoom);
  },

  /**
   * Update zoom percentage display
   */
  updateZoomDisplay() {
    const zoomLevel = document.getElementById('zoomLevel');

    if (zoomLevel) {
      zoomLevel.textContent = `${Math.round(AppState.zoom * 100)}%`;
    }
  },

  /**
   * Apply zoom to preview elements
   */
  applyZoom() {
    const canvas = document.getElementById('originalCanvas');
    const svgContainer = document.getElementById('svgContainer');

    canvas.style.transform = `scale(${AppState.zoom})`;
    canvas.style.transformOrigin = 'top left';

    svgContainer.style.transform = `scale(${AppState.zoom})`;
    svgContainer.style.transformOrigin = 'top left';

    this.updateZoomDisplay();
  },

  /**
   * Display SVG in preview
   * Ensures proper sizing and viewBox attributes
   */
  displaySVG(svgString) {
    const svgContainer = document.getElementById('svgContainer');
    svgContainer.innerHTML = svgString;

    // Get the SVG element and ensure it has proper attributes
    const svgElement = svgContainer.querySelector('svg');
    if (svgElement) {
      // If no viewBox is set, create one from width/height
      if (!svgElement.hasAttribute('viewBox')) {
        const width =
          svgElement.getAttribute('width') || svgElement.width.baseVal.value;
        const height =
          svgElement.getAttribute('height') || svgElement.height.baseVal.value;
        if (width && height) {
          svgElement.setAttribute('viewBox', `0 0 ${width} ${height}`);
        }
      }

      // Remove fixed width/height to allow responsive scaling
      svgElement.removeAttribute('width');
      svgElement.removeAttribute('height');

      // Ensure the SVG preserves aspect ratio
      svgElement.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    }

    this.applyZoom();
  },
};

// ===================================
// Application Initialization
// ===================================

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('PNG to SVG Converter - Initializing...');

  // Check if ImageTracer is available
  if (typeof ImageTracer === 'undefined') {
    console.error('ImageTracerJS library not loaded!');
    alert(
      'Error: ImageTracerJS library failed to load. Please refresh the page.',
    );
    return;
  }

  console.log('ImageTracerJS loaded successfully');

  // Initialize all modules
  FileHandler.init();
  UIController.init();
  PreviewManager.init();

  // Set default preset
  UIController.applyPreset('balanced');

  console.log('Application initialized successfully');
  console.log('Ready to convert images!');
});

// ===================================
// Error Handling
// ===================================

/**
 * Global error handler
 */
window.addEventListener('error', (event) => {
  console.error('Application error:', event.error);
  UIController.showError('An unexpected error occurred. Please try again.');
});

/**
 * Unhandled promise rejection handler
 */
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  UIController.showError('An unexpected error occurred. Please try again.');
});

// Made with Bob
