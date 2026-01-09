const canvas = document.getElementById('calibrationCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const controls = document.getElementById('controls');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const gridCountInput = document.getElementById('gridCount');
const gridCountVal = document.getElementById('gridCountVal');
const showCircleInput = document.getElementById('showCircle');
const showDiagonalsInput = document.getElementById('showDiagonals');
const rainbowModeInput = document.getElementById('rainbowMode');
const bgInput = document.getElementById('bgInput');
const clearBgBtn = document.getElementById('clearBgBtn');
const saveBtn = document.getElementById('saveBtn');
const showAdvancedInput = document.getElementById('showAdvanced');
const advancedControls = document.getElementById('advancedControls');
const penBtn = document.getElementById('penBtn');
const clearPenBtn = document.getElementById('clearPenBtn');
const screenSelect = document.getElementById('screenSelect');
const screenPickerGroup = document.getElementById('screenPickerGroup');

const borderWidthInput = document.getElementById('borderWidth');
const gridLineWidthInput = document.getElementById('gridLineWidth');
const circleWidthInput = document.getElementById('circleWidth');
const diagonalWidthInput = document.getElementById('diagonalWidth');

const borderWidthVal = document.getElementById('borderWidthVal');
const gridLineWidthVal = document.getElementById('gridLineWidthVal');
const circleWidthVal = document.getElementById('circleWidthVal');
const diagonalWidthVal = document.getElementById('diagonalWidthVal');

// State
let config = {
    gridHCount: 10,
    showCircle: true,
    showDiagonals: true,
    rainbowMode: true,
    borderWidth: 4,
    gridLineWidth: 1,
    circleWidth: 2,
    diagonalWidth: 2
};

let bgImage = null;
let drawings = []; // Array of {points: [{x,y}], color: string}
let currentPath = null;
let isPenMode = false;
let isMouseDown = false;
let screenDetails = null;

function init() {
    window.addEventListener('resize', resize);
    resize();

    // Binding UI events
    fullscreenBtn.addEventListener('click', toggleFullscreen);
    gridCountInput.addEventListener('input', (e) => {
        config.gridHCount = parseInt(e.target.value);
        gridCountVal.textContent = config.gridHCount;
        draw();
    });
    showCircleInput.addEventListener('change', (e) => {
        config.showCircle = e.target.checked;
        draw();
    });
    showDiagonalsInput.addEventListener('change', (e) => {
        config.showDiagonals = e.target.checked;
        draw();
    });
    rainbowModeInput.addEventListener('change', (e) => {
        config.rainbowMode = e.target.checked;
        draw();
    });

    bgInput.addEventListener('change', handleBgLoad);
    clearBgBtn.addEventListener('click', () => {
        bgImage = null;
        bgInput.value = ''; // Reset file input
        draw();
    });
    saveBtn.addEventListener('click', saveCanvas);

    showAdvancedInput.addEventListener('change', (e) => {
        advancedControls.classList.toggle('hidden', !e.target.checked);
    });

    // Pen toggle
    penBtn.addEventListener('click', () => {
        isPenMode = !isPenMode;
        if (isPenMode) {
            penBtn.textContent = '关闭画笔';
            penBtn.style.background = '#fd7e14';
            canvas.style.cursor = 'crosshair';
        } else {
            penBtn.textContent = '开启画笔';
            penBtn.style.background = '#6c757d';
            canvas.style.cursor = 'default';
        }
    });

    clearPenBtn.addEventListener('click', () => {
        drawings = [];
        draw();
    });

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', drawMove);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    borderWidthInput.addEventListener('input', (e) => {
        config.borderWidth = parseInt(e.target.value);
        borderWidthVal.textContent = config.borderWidth;
        draw();
    });
    gridLineWidthInput.addEventListener('input', (e) => {
        config.gridLineWidth = parseInt(e.target.value);
        gridLineWidthVal.textContent = config.gridLineWidth;
        draw();
    });
    circleWidthInput.addEventListener('input', (e) => {
        config.circleWidth = parseInt(e.target.value);
        circleWidthVal.textContent = config.circleWidth;
        draw();
    });
    diagonalWidthInput.addEventListener('input', (e) => {
        config.diagonalWidth = parseInt(e.target.value);
        diagonalWidthVal.textContent = config.diagonalWidth;
        draw();
    });

    initMultiMonitor();
    draw();
}

function resize() {
    canvas.width = window.innerWidth * window.devicePixelRatio;
    canvas.height = window.innerHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    draw();
}

function startDrawing(e) {
    if (!isPenMode) return;
    isMouseDown = true;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    currentPath = { points: [{ x, y }] };
}

function drawMove(e) {
    if (!isMouseDown || !isPenMode) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    currentPath.points.push({ x, y });
    draw();
}

function stopDrawing() {
    if (isMouseDown && currentPath) {
        drawings.push(currentPath);
    }
    isMouseDown = false;
    currentPath = null;
}

async function initMultiMonitor() {
    if ('getScreenDetails' in window) {
        try {
            screenDetails = await window.getScreenDetails();
            screenPickerGroup.classList.remove('hidden');
            updateScreenPicker();
            screenDetails.onscreenschange = updateScreenPicker;
        } catch (e) {
            console.warn("Multi-monitor permission denied or not supported.");
        }
    }
}

function updateScreenPicker() {
    screenSelect.innerHTML = '';
    screenDetails.screens.forEach((screen, i) => {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = `显示器 ${i + 1} (${screen.width}x${screen.height})`;
        if (screen === screenDetails.currentScreen) option.selected = true;
        screenSelect.appendChild(option);
    });
}

async function toggleFullscreen() {
    if (!document.fullscreenElement) {
        try {
            let options = {};
            if (screenDetails && screenSelect.value !== '') {
                const targetScreen = screenDetails.screens[screenSelect.value];
                options = { screen: targetScreen };
            }
            await document.documentElement.requestFullscreen(options);
            fullscreenBtn.textContent = '退出全屏';
        } catch (err) {
            alert(`全屏失败: ${err.message}`);
        }
    } else {
        document.exitFullscreen();
        fullscreenBtn.textContent = '进入全屏';
    }
}

function handleBgLoad(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            bgImage = img;
            draw();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function saveCanvas() {
    const link = document.createElement('a');
    link.download = `calibration-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    ctx.clearRect(0, 0, w, h);

    if (bgImage) {
        // Draw background image scaled to fit
        const scale = Math.max(w / bgImage.width, h / bgImage.height);
        const nw = bgImage.width * scale;
        const nh = bgImage.height * scale;
        const nx = (w - nw) / 2;
        const ny = (h - nh) / 2;
        ctx.drawImage(bgImage, nx, ny, nw, nh);
    } else {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
    }

    // Calculate grid
    const cellSize = w / config.gridHCount;
    const gridVCount = Math.floor(h / cellSize);
    const startY = (h - (gridVCount * cellSize)) / 2;

    drawGrid(w, h, cellSize, gridVCount, startY);
    if (config.showDiagonals) drawDiagonals(w, h);
    if (config.showCircle) drawCenterCircle(w, h);
    drawDrawings();
    drawBorder(w, h);
}

function drawDrawings() {
    ctx.strokeStyle = 'rgba(255, 255, 0, 0.6)'; // Translucent yellow
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([]);

    const drawPath = (path) => {
        if (path.points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length; i++) {
            ctx.lineTo(path.points[i].x, path.points[i].y);
        }
        ctx.stroke();
    };

    drawings.forEach(drawPath);
    if (currentPath) drawPath(currentPath);
}

function drawGrid(w, h, cellSize, gridVCount, startY) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = config.gridLineWidth;

    const getRainbowColor = (index, total) => {
        if (!config.rainbowMode) return '#fff';
        const hue = (index / total) * 360;
        return `hsl(${hue}, 100%, 50%)`;
    };

    // Drawing large grids and nested sub-grids
    for (let i = 0; i <= config.gridHCount; i++) {
        const x = i * cellSize;

        // Vertical lines
        ctx.beginPath();
        ctx.setLineDash([]);
        ctx.strokeStyle = getRainbowColor(i, config.gridHCount);
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();

        // Sub-grids (dashed)
        if (i < config.gridHCount) {
            ctx.beginPath();
            ctx.setLineDash([2, 2]);
            ctx.strokeStyle = '#fff'; // Keep sub-grids white as requested
            const subSize = cellSize / 5;
            for (let j = 1; j < 5; j++) {
                const sx = x + j * subSize;
                ctx.moveTo(sx, 0);
                ctx.lineTo(sx, h);
            }
            ctx.stroke();
        }
    }

    for (let i = 0; i <= gridVCount; i++) {
        const y = startY + i * cellSize;

        // Horizontal lines
        ctx.beginPath();
        ctx.setLineDash([]);
        ctx.strokeStyle = getRainbowColor(i, gridVCount);
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();

        // Sub-grids (dashed)
        if (i < gridVCount) {
            ctx.beginPath();
            ctx.setLineDash([2, 2]);
            ctx.strokeStyle = '#fff';
            const subSize = cellSize / 5;
            for (let j = 1; j < 5; j++) {
                const sy = y + j * subSize;
                ctx.moveTo(0, sy);
                ctx.lineTo(w, sy);
            }
            ctx.stroke();
        }
    }
    ctx.setLineDash([]);
}

function drawBorder(w, h) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = config.borderWidth;
    ctx.strokeRect(config.borderWidth / 2, config.borderWidth / 2, w - config.borderWidth, h - config.borderWidth);
}

function drawCenterCircle(w, h) {
    ctx.strokeStyle = '#f00';
    ctx.lineWidth = config.circleWidth;
    ctx.beginPath();
    // Circle diameter equals height, tangents top and bottom
    const radius = h / 2;
    ctx.arc(w / 2, h / 2, radius - config.circleWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
}

function drawDiagonals(w, h) {
    ctx.strokeStyle = '#00f';
    ctx.lineWidth = config.diagonalWidth;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
}

init();
