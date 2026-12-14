// 1. 先隨便要求啟動一顆鏡頭（把「允許」的權限視窗逼出來）
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(initialStream => {
            // 2. 只要一按允許，鏡頭的真實名字就會解鎖，接著掃描所有設備：
            return navigator.mediaDevices.enumerateDevices().then(devices => {
                return { devices, initialStream };
            });
        })
        .then(({ devices, initialStream }) => {
            // 3. 尋找 Brio 500
            let brioCamera = devices.find(device => 
                device.kind === 'videoinput' && device.label.includes('Brio 500')
            );

            if (brioCamera) {
                console.log("✅ 成功找到指定鏡頭：", brioCamera.label);
                initialStream.getTracks().forEach(track => track.stop());
                
                return navigator.mediaDevices.getUserMedia({ 
                    video: { deviceId: { exact: brioCamera.deviceId } } 
                });
            } else {
                console.warn("⚠️ 找不到 Brio 500，繼續使用預設鏡頭");
                return initialStream; 
            }
        })
        .then(stream => {
            let videoEl = document.getElementById('webcam');
            if (videoEl) {
                videoEl.srcObject = stream;
                videoEl.play();
            }
        })
        .catch(err => {
            console.error("❌ 鏡頭啟動失敗：", err);
        });
}

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

const bgmGame = new Audio('image/game.mp3'); 
bgmGame.loop = true; 
const bgmThiefEnd = new Audio('image/thief.mp3'); 
bgmThiefEnd.loop = true;

let count = 0;
const maxForks = 10;
const counterDisplay = document.getElementById('counter');
const submitBtn = document.getElementById('submit-btn');
const bgImage = document.getElementById('bg-image');
const hintBtn = document.getElementById('hint-btn');

const introScreen = document.getElementById('intro-screen');
const introVideo = document.getElementById('intro-video');
const chatScreen = document.getElementById('chat-screen');
const chatContinueHint = document.getElementById('chat-continue-hint');
const forkGuideOverlay = document.getElementById('fork-guide-overlay');
let forkGuideStarted = false;

const chatImages = [
    'image/IMG_3052.PNG',
    'image/IMG_3053.PNG',
    'image/IMG_3054.PNG',
    'image/IMG_3068.PNG',
    'image/IMG_3069.PNG'
];

const chatSounds = [
    'image/sound1.mp3', 
    'image/sound1.mp3', 
    'image/sound1.mp3', 
    'image/sound1.mp3', 
    'image/sound1.mp3'  
];
let currentChatIndex = 0;
let isAnimating = false; // 防連點鎖

const video = document.getElementById('webcam');
const printCanvas = document.getElementById('print-canvas');
const ctx = printCanvas.getContext('2d');

// ======== 「請找到這些叉子」提示畫面控制 ========
function showForkGuide() {
    if (!forkGuideOverlay || forkGuideStarted) return;
    forkGuideOverlay.style.display = 'flex';
    forkGuideOverlay.classList.remove('is-hidden');
}

function startForkGame() {
    document.body.classList.add('game-active');
    bgmGame.play().catch(e => console.log("等待音樂檔"));

    document.getElementById('tensionTimer').style.display = 'block';
    document.getElementById('counter').style.display = 'block';
    document.getElementById('hint-btn').style.display = 'block';

    startGameTimer();
}

if (forkGuideOverlay) {
    forkGuideOverlay.addEventListener('click', () => {
        if (forkGuideStarted) return;
        forkGuideStarted = true;

        forkGuideOverlay.classList.add('is-hidden');
        setTimeout(() => {
            forkGuideOverlay.style.display = 'none';
            startForkGame();
        }, 350);
    });
}

// ======== 對話推進邏輯 ========
function showNextMessage() {
    // 階段一：依序顯示對話圖片 (0~4)
    if (currentChatIndex < chatImages.length) {
        if (chatContinueHint) chatContinueHint.classList.add('is-visible');

        let msgAudio = new Audio(chatSounds[currentChatIndex]);
        msgAudio.play().catch(e => console.log("等待音效檔放入"));

        const img = document.createElement('img');
        img.src = chatImages[currentChatIndex];
        img.className = 'chat-msg';
        chatScreen.appendChild(img);
        
        setTimeout(() => { img.style.opacity = '1'; }, 10);

        // 第一句話出現時，收據慢慢降落與發出聲音
        if (currentChatIndex === 0) {
            setTimeout(() => {
                const receipt = document.getElementById('receipt-img');
                if (receipt) receipt.classList.add('slide-down');
                
                let receiptAudio = new Audio('image/receipt.mp3'); 
                receiptAudio.play().catch(e => console.log("等待收據音效檔放入"));
            }, 300); 
        }
        
        currentChatIndex++;
    } 
    // 階段二：對話全部顯示完畢後，玩家「再點一次」才會出現提示文字
    else if (currentChatIndex === chatImages.length) {
        if (chatContinueHint) chatContinueHint.classList.remove('is-visible');
        const hint = document.getElementById('chat-hint');
        if (hint) hint.classList.add('show');
        
        currentChatIndex++;
    } 
    // 階段三：滑動到遊戲主場景，先顯示「請找到這些叉子」提示畫面
    else {
        if (chatContinueHint) chatContinueHint.classList.remove('is-visible');
        document.body.classList.add('game-active');
        chatScreen.style.pointerEvents = 'none';

        window.scrollTo({
            top: window.innerHeight,
            behavior: 'smooth'
        });

        setTimeout(() => {
            showForkGuide();
        }, 450);
    }
}

// ======== 點擊開場影片 ========
introScreen.onclick = function() {
    if (isAnimating) return; 
    isAnimating = true;

    window.scrollTo(0, 0); 
    introScreen.style.opacity = '0';
    
    setTimeout(() => {
        introScreen.style.display = 'none';
        if (introVideo) introVideo.pause(); 
        if (chatContinueHint) chatContinueHint.classList.add('is-visible');

        showNextMessage();
        isAnimating = false;
    }, 500);
};

// ======== 點擊全白對話畫面 ========
chatScreen.onclick = function() {
    showNextMessage(); 
};

window.onload = function() {
    if (introVideo) {
        introVideo.muted = false; 
        let playPromise = introVideo.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                introVideo.muted = true;
                introVideo.play();
            });
        }
    }

    document.body.classList.remove('game-active');
    window.scrollTo(0, 0);
    setTimeout(() => { window.scrollTo(0, 0); }, 50);

    let totalHeight = bgImage.clientHeight;
    if (totalHeight < 1000) { totalHeight = 4000; }
    scatterForks(totalHeight);
};

function scatterForks(totalHeight) {
    const forks = document.querySelectorAll('.fork');
    const totalWidth = window.innerWidth;

    forks.forEach(fork => {
        const randomX = Math.floor(Math.random() * (totalWidth - 100)); 
        const startY = totalHeight * 0.12;
        const rangeY = totalHeight * 0.85; 
        const randomY = Math.floor(Math.random() * rangeY) + startY;
        
        fork.style.left = randomX + 'px';
        fork.style.top = randomY + 'px';
        
        fork.onclick = function() {
            if (!forkGuideStarted) return; // 未點擊「點擊以開始」前不允許點叉子
            if (this.classList.contains('clicked')) return;
            
            let forkAudio = new Audio('image/fork.mp3');
            forkAudio.play().catch(e => console.log("等待叉子音效檔放入"));

            this.classList.add('clicked');
            this.classList.remove('hint-highlight'); 
            this.classList.add('spin-flash-effect');
            
            count++;
            counterDisplay.innerText = `找到的叉子數量：${count} / 10`;
            
            setTimeout(() => {
                if (count === maxForks) {
                    submitBtn.style.display = 'block';
                    hintBtn.style.display = 'none';

                    document.getElementById('tensionTimer').style.display = 'none';
                    stopGameTimer();

                    setTimeout(() => { 
                        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); 
                    }, 300);
                }
            }, 600); 
        };
    });
}

hintBtn.onclick = function() {
    const remainingForks = Array.from(document.querySelectorAll('.fork')).filter(f => !f.classList.contains('clicked'));
    if (remainingForks.length > 0) {
        const randomIndex = Math.floor(Math.random() * remainingForks.length);
        const targetFork = remainingForks[randomIndex];
        targetFork.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetFork.classList.add('hint-highlight');
    }
};

function typeWriter(element, text, speed, callback) {
    let i = 0;
    element.innerHTML = "";
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        } else {
            if (callback) callback(); 
        }
    }
    type();
}

submitBtn.onclick = function() {
    const blackScreen = document.getElementById('black-screen');
    const thief = document.getElementById('thief-character'); 
    const text1 = document.getElementById('typewriter-text1');
    const text2 = document.getElementById('typewriter-text2');

    submitBtn.style.display = 'none';
    blackScreen.style.display = 'flex';

    bgmGame.pause();
    bgmGame.currentTime = 0; 
    bgmThiefEnd.play().catch(e => console.log("等待音樂檔"));

    setTimeout(() => { thief.style.opacity = '1'; }, 600);

    setTimeout(() => {
        typeWriter(text1, "", 150, () => {
            text1.classList.add('done'); 
            setTimeout(() => {
                thief.classList.add('run-away');
                setTimeout(() => {
                    text1.style.display = 'none';
                    setTimeout(() => {
                        text2.style.visibility = 'visible';
                        
                        const msg = "原以為可以順利下班，\n實際上你遇到了偷走叉子的客人，\n他在你沒注意到的時候，帶著叉子離開餐廳了。\n\n少了一隻叉子，\n老闆發現之後非常生氣，\n嚴厲責罵了你，並且讓你以賠償損失為由扣了薪水。";
                        
                        typeWriter(text2, msg, 125, () => {
                            text2.classList.add('done'); 
                            setTimeout(takePhotoAndPrint, 1500);
                        });
                    }, 300);
                }, 1000); 
            }, 500); 
        });
    }, 1800); 
};

// ======== 畫布上下翻轉 180 度（避開 Firefox 列印旋轉相容性問題） ========
function flipCanvas180(canvas) {
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    const canvasCtx = canvas.getContext('2d');
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;

    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0);

    canvasCtx.save();
    canvasCtx.setTransform(1, 0, 0, 1, 0, 0);
    canvasCtx.fillStyle = '#ffffff';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

    canvasCtx.translate(canvas.width / 2, canvas.height / 2);
    canvasCtx.rotate(Math.PI);
    canvasCtx.drawImage(tempCanvas, -canvas.width / 2, -canvas.height / 2);
    canvasCtx.restore();
}

// ======== 58mm 熱感應印表機專用排版 (上下倒轉列印版) ========
function takePhotoAndPrint() {
    const itemBg = document.getElementById('print-item-bg');
    
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeString = `${year}/${month}/${day} ${hours}:${minutes}`;
    
    let cupWidth = 280; 
    let cupHeight = 550; 
    if (itemBg && itemBg.naturalWidth > 0) {
        const aspectRatio = itemBg.naturalHeight / itemBg.naturalWidth;
        cupHeight = Math.round(cupWidth * aspectRatio);
    }

    function drawReceiptContent(isDryRun) {
        let currentY = 80;

        // 翻轉 180 度後，這裡會變成「整張單據印完後，最後吐出來的那段空白」
        // 想要最後多留多長的白紙，就改這裡的數字（例如 300～800）
        currentY += 2500;

        // 如果想測試它到底有沒有跑到最後，先放一個極小的點在正中央（x = 192）；測完想純留白可刪掉這三行
        if (!isDryRun) {
            ctx.fillStyle = '#999999';
            ctx.fillRect(191, currentY, 100, 4);
        }
        currentY += 1500;
        
        ctx.fillStyle = 'black';
        ctx.textAlign = 'center';
        ctx.font = 'bold 22px monospace';
        ctx.fillText("*******************************", 192, currentY); currentY += 30;
        
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText("交 易 明 細", 192, currentY); currentY += 50;
        
        ctx.font = 'bold 22px monospace';
        ctx.fillText("*******************************", 192, currentY); currentY += 30;

        ctx.font = 'bold 22px monospace';
        ctx.fillText("    ", 192, currentY); currentY += 100;
        
        // 餐廳資訊
        ctx.textAlign = 'left';
        ctx.font = '22px sans-serif';
        ctx.fillText("餐廳0284 台北市大安區和平東路二段155巷98號 01-38", 15, currentY); currentY += 30;
        ctx.fillText("餐廳電話: 02-4040-8240", 15, currentY); currentY += 30;
        ctx.fillText("機284001", 15, currentY); currentY += 30;
        ctx.fillText("序882700 -38", 15, currentY); currentY += 30;
        ctx.fillText("--------------------------------------------------", 15, currentY); currentY += 25;
        ctx.fillText(`${timeString} 0126`, 15, currentY); currentY += 30;
        
        // 表格開頭
        ctx.fillText("--------------------------------------------------", 15, currentY); currentY += 25;
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText("品名          數量  單價  金額", 15, currentY); currentY += 25;
        ctx.font = '22px sans-serif';
        ctx.fillText("   ", 15, currentY); currentY += 25;
        
        // 品項 1
        ctx.font = '22px sans-serif';
        ctx.fillText("時薪", 15, currentY); currentY += 25;
        ctx.font = '22px sans-serif';
        ctx.fillText("                2   196  392 TX", 15, currentY); currentY += 25;
        
        // 品項 2
        ctx.font = '22px sans-serif';
        ctx.fillText("叉子", 15, currentY); currentY += 25;
        ctx.font = '22px sans-serif';
        ctx.fillText("                -1   -50  -50 TX", 15, currentY); currentY += 25;
        ctx.font = '22px sans-serif';
        ctx.fillText("   ", 15, currentY); currentY += 25;

        // 畫杯子與臉的準備
        let cupTopY = currentY; 
        let faceWidth = 230; 
        let faceX = 192 - (faceWidth / 2); 
        let faceY = cupTopY + 100;   
        let faceHeight = cupHeight - 100; 

        let videoWidth = video.videoWidth || 640;
        let videoHeight = video.videoHeight || 480;
        let sourceWidth = 480; 
        let sourceHeight = videoHeight;
        let sx = (videoWidth - sourceWidth) / 2;
        let sy = 0;

        if (!isDryRun) {
            ctx.filter = 'contrast(400%) brightness(100%) grayscale(100%)'; 
            if (video && video.readyState >= 2) {
                ctx.drawImage(video, sx, sy, sourceWidth, sourceHeight, faceX, faceY, faceWidth, faceHeight);
            }
            ctx.filter = 'none';

            // 上方白色漸層
            let topFadeHeight = 380; 
            let topGradient = ctx.createLinearGradient(0, faceY, 0, faceY + topFadeHeight);
            topGradient.addColorStop(0, 'rgb(255, 255, 255)'); 
            topGradient.addColorStop(1, 'rgba(255, 255, 255, 0)'); 
            ctx.fillStyle = topGradient;
            ctx.fillRect(faceX, faceY, faceWidth, topFadeHeight);

            // 下方白色漸層
            let bottomFadeHeight = 300; 
            let fadeY = faceY + faceHeight - bottomFadeHeight; 
            let bottomGradient = ctx.createLinearGradient(0, fadeY, 0, faceY + faceHeight);
            bottomGradient.addColorStop(0, 'rgba(255, 255, 255, 0)'); 
            bottomGradient.addColorStop(1, 'rgba(255, 255, 255, 1)'); 
            ctx.fillStyle = bottomGradient;
            ctx.fillRect(faceX, fadeY, faceWidth, bottomFadeHeight);
            
            ctx.fillStyle = 'black'; 

            // 覆蓋透明杯子外觀
            if (itemBg && itemBg.complete) {
                ctx.drawImage(itemBg, 52, cupTopY, cupWidth, cupHeight); 
            }
        }
        
        currentY = cupTopY + cupHeight + 200;

        // 結帳總計
        ctx.font = '22px sans-serif';
        ctx.fillText("--------------------------------", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("共 2 項  內用:", 15, currentY); 
        ctx.textAlign = 'right';
        ctx.font = '22px sans-serif';
        ctx.fillText("342", 350, currentY); currentY += 30;

        ctx.textAlign = 'left';
        ctx.font = '22px sans-serif';
        ctx.fillText("         總計:", 15, currentY); 
        ctx.textAlign = 'right';
        ctx.font = '22px sans-serif';
        ctx.fillText("342", 350, currentY); currentY += 30;

        ctx.textAlign = 'left';
        ctx.font = '22px sans-serif';
        ctx.fillText("發票金額", 15, currentY); 
        ctx.textAlign = 'right';
        ctx.font = '22px sans-serif';
        ctx.fillText("342", 350, currentY); currentY += 35;
        
        ctx.textAlign = 'left';
        ctx.font = '22px sans-serif';
        ctx.fillText("信用卡卡號: ************0081", 15, currentY); currentY += 50;
        ctx.font = '22px sans-serif';
        ctx.fillText("  ", 15, currentY); currentY += 100;

        ctx.textAlign = 'left';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText("備註：", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("1. 商品退貨，請持本聯辦理。", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("2. 請妥善保管您的消費明細聯，瑕", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("   疵商品退貨或更換，請憑交易明", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("   細，並於七日之內辦理。", 15, currentY); currentY += 30;
        ctx.font = '22px sans-serif';
        ctx.fillText("  ", 15, currentY); currentY += 200;

        // 底部結局宣判
        ctx.textAlign = 'center';
        if (!isDryRun) {
            ctx.lineWidth = 2;
            ctx.strokeRect(50, currentY - 30, 284, 45); 
        }
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText("歡 迎 您 再 度 光 臨", 192, currentY); 
        ctx.fillText("  ", 15, currentY); currentY += 500;

        return currentY + 500; 
    }

    // 第一步：先跑一次不畫圖的流程，算出精準的總高度
    printCanvas.width = 384;
    printCanvas.height = drawReceiptContent(true); 
    
    // 填滿白底
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, printCanvas.width, printCanvas.height);
    ctx.restore();
    
    // 第二步：畫布高度確認後，真正把文字跟圖片畫上去
    drawReceiptContent(false);

    // 第三步：將整張收據畫布上下翻轉 180 度
    flipCanvas180(printCanvas);

    // 呼叫列印
    setTimeout(() => {
        window.print();
        setTimeout(() => { location.reload(); }, 1500); 
    }, 800); 
}

// ==========================================
// 💡 壓迫感計時器與震動系統底層邏輯
// ==========================================
let gameStartTime = 0;
let isGameRunning = false;
const SHAKE_START_TIME = 20000; // 20秒後開始震動
const MAX_SHAKE = 7;            // 最大震動幅度限制

function startGameTimer() {
    gameStartTime = Date.now();
    isGameRunning = true;
    updateGameLoop();
}

function stopGameTimer() {
    isGameRunning = false;
    document.getElementById('game-area').style.transform = `translate(0px, 0px)`; 
}

function updateGameLoop() {
    if (!isGameRunning) return;

    let elapsedTime = Date.now() - gameStartTime;

    let minutes = Math.floor(elapsedTime / 60000);
    let seconds = Math.floor((elapsedTime % 60000) / 1000);
    let milliseconds = Math.floor((elapsedTime % 1000) / 10); 

    let formattedTime = 
        String(minutes).padStart(2, '0') + ":" + 
        String(seconds).padStart(2, '0') + ":" + 
        String(milliseconds).padStart(2, '0');
    
    document.getElementById('tensionTimer').innerText = formattedTime;

    let shakeIntensity = 0;
    if (elapsedTime > SHAKE_START_TIME) {
        shakeIntensity = (elapsedTime - SHAKE_START_TIME) / 1000; 
        if (shakeIntensity > MAX_SHAKE) {
            shakeIntensity = MAX_SHAKE; 
        }
    }

    if (shakeIntensity > 0) {
        let randomX = (Math.random() - 0.5) * 2 * shakeIntensity;
        let randomY = (Math.random() - 0.5) * 2 * shakeIntensity;
        document.getElementById('game-area').style.transform = `translate(${randomX}px, ${randomY}px)`;
    } else {
        document.getElementById('game-area').style.transform = `translate(0px, 0px)`;
    }

    requestAnimationFrame(updateGameLoop);
}

// ==========================================
// ✨ 保留原本滑鼠＋全螢幕 Canvas 星星拖尾
// ==========================================
(function initCanvasCursorTrail() {
    const canvas = document.createElement('canvas');
    canvas.id = 'cursor-trail-canvas';
    canvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 2147483647;
    `;
    document.body.appendChild(canvas);

    const trailCtx = canvas.getContext('2d');
    const stars = [];
    const colors = ['#FFE066', '#FFD43B', '#FFF3BF', '#FFA94D'];
    let lastSpawnTime = 0;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 列印時隱藏拖尾畫布
    const printStyle = document.createElement('style');
    printStyle.textContent = `
        @media print {
            #cursor-trail-canvas { display: none !important; }
        }
    `;
    document.head.appendChild(printStyle);

    function drawStar(x, y, radius, color, alpha, rotation) {
        trailCtx.save();
        trailCtx.globalAlpha = Math.max(0, alpha);
        trailCtx.translate(x, y);
        trailCtx.rotate(rotation);
        trailCtx.fillStyle = color;
        trailCtx.beginPath();
        const spikes = 5;
        const innerRadius = radius * 0.45;
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? radius : innerRadius;
            const angle = (i * Math.PI) / spikes;
            const sx = Math.cos(angle) * r;
            const sy = Math.sin(angle) * r;
            if (i === 0) trailCtx.moveTo(sx, sy);
            else trailCtx.lineTo(sx, sy);
        }
        trailCtx.closePath();
        trailCtx.fill();
        trailCtx.restore();
    }

    window.addEventListener('mousemove', (e) => {
        const now = Date.now();
        if (now - lastSpawnTime < 18) return;
        lastSpawnTime = now;

        stars.push({
            x: e.clientX + (Math.random() - 0.5) * 10,
            y: e.clientY + (Math.random() - 0.5) * 10,
            radius: 5 + Math.random() * 5,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 0.95,
            vy: 0.4 + Math.random() * 0.8,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.12
        });
    }, { passive: true });

    function animateTrail() {
        trailCtx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = stars.length - 1; i >= 0; i--) {
            const s = stars[i];
            s.y += s.vy;
            s.rotation += s.vRot;
            s.alpha -= 0.025;
            s.radius *= 0.97;

            if (s.alpha <= 0 || s.radius <= 0.5) {
                stars.splice(i, 1);
            } else {
                drawStar(s.x, s.y, s.radius, s.color, s.alpha, s.rotation);
            }
        }
        requestAnimationFrame(animateTrail);
    }
    animateTrail();
})();
