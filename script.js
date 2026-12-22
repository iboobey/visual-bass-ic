

const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let audioCtx;
let analyzer;
let data;



file.onchange = () => {
    if (!file.files.length) return;

    audio.src = URL.createObjectURL(file.files[0]);
};


audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = .75

        data = new Uint8Array(analyzer.frequencyBinCount);

        draw();
    }

    audioCtx.resume()
};


function draw() {
    analyzer.getByteFrequencyData(data);

    ctx.clearRect(0,0,canvas.clientWidth, canvas.height);

    const barWidth = canvas.width / data.length

    for (let i = 0; i < data.length; i++) {
        const height = (data[i] / 255) * canvas.height ;

        ctx.fillStyle = `hsl(${i / data.length * 360 + 5}, 80%, 60%)`

        ctx.fillRect(
            i * barWidth,
            canvas.height - height,
            barWidth - 1,
            height
        );
    }

    requestAnimationFrame(draw)
}