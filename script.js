

const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const modeButtons = document.querySelectorAll("[data-mode]");
const preloadedAudios = document.getElementById("preloadedAudios");

let uploadedAudioUrl = null
let visualizerMode = "bars";
let audioCtx;
let analyzer;

let data;
let waveformData;
let particles = [];


preloadedAudios.addEventListener("change", () => {
         if (!preloadedAudios.value) return;
         audio.src = preloadedAudios.value;
         audio.load();
         audio.play();
    });


file.onchange = () => {
    if (!file.files.length) return;

    audio.src = URL.createObjectURL(file.files[0]);
};


function selectMode (mode) {
    visualizerMode = mode;

    modeButtons.forEach((button) => {
        const selected = button.dataset.mode === mode;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}


audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);
        
        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.75;
        
        waveformData = new Uint8Array(analyzer.fftSize);
        data = new Uint8Array(analyzer.frequencyBinCount);
        
        createParticles();
        
        draw();
    }
    
    audioCtx.resume();
};

modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        selectMode(button.dataset.mode);
    });
});

selectMode(visualizerMode);


function barDraw() {
    analyzer.getByteFrequencyData(data);
    
    ctx.clearRect(0,0,canvas.clientWidth, canvas.height);
    
    const barWidth = canvas.width / data.length;
    const centerY = canvas.height / 2;
    
    for (let i = 0; i < data.length; i++) {
        
        const amplitude = data[i] / 255;
        const height = amplitude* canvas.height / 2 ;
        
        const radius = 4;
        let total = 0;
        
        for (let offset = -radius; offset <= radius; offset++) {
            const neighborIndex = Math.max(0, Math.min(data.length - 1, i + offset));
            total += data[neighborIndex];
        } 
        
        
        const colorAmplitude = total / ((radius * 2 + 1) * 255);
        const hue = 220 - colorAmplitude * 220;
        
        ctx.fillStyle = `hsl(${hue}, 90%, 60%)`;
        
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        
        
        
        
        const x = i * barWidth;
        
        ctx.fillRect(
            x,
            centerY - height,
            barWidth - 1,
            height
        );
        
        ctx.fillRect(
            x,
            centerY,
            barWidth - 1,
            height
        );
    }
}


function waveDraw() {
    analyzer.getByteTimeDomainData(waveformData);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const centerY = canvas.height / 2;
    
    ctx.beginPath();
    
    for (let i = 0; i < waveformData.length; i++) {
        
        const radius = 4;
        let total = 0;
        
    for (let offset = -radius; offset <= radius; offset++) {
            const neighborIndex = Math.max(0, Math.min(waveformData.length - 1, i + offset));
            total += waveformData[neighborIndex];
        } 
        
        const smoothedSample = total / (radius * 2 + 1);
        const sample = (smoothedSample - 128) / 128;
        const y = centerY + sample * canvas.height / 2;
        const x = i / (waveformData.length - 1) * canvas.width;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, "#00eeff");
    gradient.addColorStop(0.5, "#8800ff");
    gradient.addColorStop(1, "#ff00c8");

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.shadowColor = "#8b00ff";
    ctx.shadowBlur = 12;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.stroke();
}


function createParticles () {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const minSize = Math.min(canvas.height, canvas.width);

    particles = Array.from({length: 48}, () => {
        const angle = Math.random() * Math.PI * 2;
        const radius = minSize * (0.25 + Math.random() / 3);

        return {
            x: centerX + Math.cos(angle) * radius,
            y: centerY + Math.sin(angle) * radius,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            frequencyIndex: Math.floor(Math.random() * data.length),
            size: 1 + Math.random() * 2
        };
    });
}


function circleParticlesDraw () {
    analyzer.getByteFrequencyData(data);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const minSize = Math.min(canvas.height, canvas.width);
    const innerRadius = minSize * 0.16
    const barNumber = data.length


    for (let i = 0; i < barNumber; i++) {
        const amplitude = data[i] / 255;
        const angle = (i / barNumber) * Math.PI * 2 ;
        const outerRadius = 10 + innerRadius + amplitude * minSize / 5;
        
        const x1 = centerX + Math.cos(angle) * innerRadius;
        const y1 = centerY + Math.sin(angle) * innerRadius;
        const x2 = centerX + Math.cos(angle) * outerRadius;
        const y2 = centerY + Math.sin(angle) * outerRadius;

        ctx.strokeStyle = `hsl(${190 + amplitude * 140}, 95%, 60%)`;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    for (const particle of particles) {
        const power = data[particle.frequencyIndex] / 255;

        const dx = particle.x - centerX;
        const dy = particle.y - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;

        const targetRadius = minSize * (0.40 + power * 0.03);
        const radialForce = (targetRadius - distance) * 0.006;
        const spin = 0.015 + power * 0.03;

        particle.vx += (dx / distance) * radialForce - (dy / distance) * spin;
        particle.vy += (dy / distance) * radialForce + (dx / distance) * spin;

        particle.vx *= 0.96;
        particle.vy *= 0.96;

        particle.x += particle.vx;
        particle.y += particle.vy;



        const color = `hsl(${200 + power * 160}, 100%, 67%)`;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = power * 2 + 16;
    
        ctx.beginPath();
    
        ctx.arc(
            particle.x,
            particle.y,
            particle.size + power * 2,
            0,
            Math.PI * 2
        );
        
        ctx.fill();
    }
}


function draw() {
    if (visualizerMode === "bars") {
        barDraw();
    } else if (visualizerMode === "wave") {
        waveDraw();
    } else if (visualizerMode === "circle") {
        circleParticlesDraw();
    }
    
    requestAnimationFrame(draw);
}