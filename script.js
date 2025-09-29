// Initialize the Fabric.js Canvas
const canvas = new fabric.Canvas('result-canvas');
let maskObject = null; 
const MASK_FILE_NAME = 'Billions_Mask.png'; // Pastikan nama file ini benar!

const downloadBtn = document.getElementById('downloadBtn');
const customColorPicker = document.getElementById('customColorPicker');
const canvasOverlayText = document.getElementById('canvas-overlay-text');

// Helper function to load an image using Promise (handles file loading robustness)
function loadFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// --- 1. Event Listener for Avatar Upload ---
document.getElementById('uploadAvatar').addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;

    canvasOverlayText.style.display = 'none'; // Hide the placeholder text

    try {
        // Use the Promise helper to reliably load the file
        const dataURL = await loadFileAsDataURL(file);

        // Clear old canvas content
        canvas.clear();
        
        // Add the avatar image
        fabric.Image.fromURL(dataURL, function(img) {
            // Scale image to fit canvas while maintaining aspect ratio
            const scaleFactor = Math.min(canvas.width / img.width, canvas.height / img.height);
            img.set({
                scaleX: scaleFactor,
                scaleY: scaleFactor,
                selectable: false, // Avatar cannot be moved by user
                originX: 'center',
                originY: 'center',
                top: canvas.height / 2,
                left: canvas.width / 2,
            });
            canvas.add(img);
            canvas.renderAll();

            // Load the default mask after avatar is ready
            loadDefaultMask();
        });
    } catch (error) {
        console.error("Error loading avatar file:", error);
        alert("Gagal memuat file gambar. Pastikan file berformat PNG/JPG.");
        canvasOverlayText.style.display = 'block';
    }
});

// --- 2. Function to Load Mask Template ---
function loadDefaultMask() {
    // IMPORTANT: crossOrigin: 'anonymous' is required for filters to work
    fabric.Image.fromURL(MASK_FILE_NAME, function(img) {
        // Remove old mask object if it exists
        if (maskObject) {
            canvas.remove(maskObject);
        }

        // Set mask properties (draggable, resizable, etc.)
        maskObject = img.set({
            left: canvas.width / 2,
            top: canvas.height / 2,
            originX: 'center',
            originY: 'center',
            scaleX: 0.3, // Start with a smaller scale
            scaleY: 0.3,
            hasControls: true, 
            lockScalingFlip: true, 
            cornerColor: '#007bff',
            transparentCorners: false
        });

        canvas.add(maskObject);
        canvas.setActiveObject(maskObject); // Auto-select the mask for easy positioning
        canvas.renderAll();
        downloadBtn.disabled = false;
        
        // Apply the current color picker value as the default mask color
        applyMaskColor(customColorPicker.value); 
    }, { crossOrigin: 'anonymous' });
}

// --- 3. Function to Change Mask Color using BlendColor Filter ---
function applyMaskColor(color) {
    if (maskObject) {
        // Clear existing filters
        maskObject.filters = [];
        
        // Use BlendColor filter with 'multiply' mode for reliable color overlay
        const blendFilter = new fabric.Image.filters.BlendColor({ 
            color: color, 
            mode: 'multiply', 
            alpha: 1 
        });

        maskObject.filters.push(blendFilter);

        // Apply filters and re-render the canvas
        maskObject.applyFilters();
        canvas.renderAll();
    }
}

// Event Listener for Custom Color Picker
customColorPicker.addEventListener('input', function(e) {
    const color = e.target.value;
    applyMaskColor(color);
});


// --- 4. Event Listener for Download Button ---
downloadBtn.addEventListener('click', function() {
    if (!maskObject) return;

    // Discard active object controls (corner squares/borders) before exporting
    canvas.discardActiveObject(); 
    canvas.renderAll();

    // Get the image data URL
    const dataURL = canvas.toDataURL({
        format: 'png',
        quality: 1.0
    });
    
    // Create a temporary link element to trigger the download
    const link = document.createElement('a');
    link.download = 'avatar_masked_pro.png';
    link.href = dataURL;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Re-select the mask object so the user can continue editing
    canvas.setActiveObject(maskObject);
    canvas.renderAll();
});