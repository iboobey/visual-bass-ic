

const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const toggleView = document.getElementById("toggleView");



let visualizerMode = "bars";
let audioCtx;
let analyzer;
let data;
let waveformData;



file.onchange = () => {
    if (!file.files.length) return;

    audio.src = URL.createObjectURL(file.files[0]);
};


toggleView.addEventListener("click", () => {
    visualizerMode = visualizerMode === "bars" ? "wave" : "bars";

    toggleView.textContent = visualizerMode === "wave" ? "Swith to bars view" : "Switch to wave view";
});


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
        
        draw();
    }
    
    audioCtx.resume();
};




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


function draw() {
    if (visualizerMode === "wave") {
        waveDraw();
    } else {
        barDraw();
    }

    requestAnimationFrame(draw);
}

