
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 560;

canvas.width = W;
canvas.height = H;

let health = 1000;
let hits = 0;
let damage = 0;
let destroyed = false;

let hammer = { x: 450, y: 100, swing: 0 };
let parts = [];
let particles = [];
let cracks = 0;
let ovenDamage = 0;

const messages = [
    "💥 BOOOOM! Die Küchenfront fliegt!",
    "🔨 Die Schublade hat es erwischt!",
    "😵 IKEA bekommt einen Anruf!",
    "💥 Die Arbeitsplatte bekommt Risse!",
    "🪵 Das Holz splittert!",
    "😂 Der Monteur kündigt!",
    "🔨 VOLLTREFFER!",
    "💀 Das hält kein Dübel aus!"
];

// Küche aufbauen
function buildKitchen() {

    health = 1000;
    hits = 0;
    damage = 0;
    destroyed = false;
    cracks = 0;
    ovenDamage = 0;
    particles = [];

    parts = [];

   // GROẞER KÜHLSCHRANK LINKS
    addPart(55, 145, 65, 315, "fridge");
    addPart(122, 145, 65, 315, "fridge");

    // OBERE KÜCHENSCHRÄNKE
    addPart(220, 155, 140, 115, "door");
    addPart(365, 155, 140, 115, "door");
    addPart(510, 155, 140, 115, "door");

    // UNTERE SCHRÄNKE
    addPart(220, 315, 135, 145, "door");

    // BACKOFEN
    addPart(365, 315, 135, 145, "oven");

    // SCHUBLADEN
    addPart(510, 315, 140, 70, "drawer");
    addPart(510, 390, 140, 70, "drawer");

    // GROSSE SPÜLMASCHINE RECHTS
    addPart(685, 315, 140, 145, "dishwasher");

    updateUI();
}

// Einzelnes Küchenteil

function addPart(x, y, w, h, type) {

    parts.push({
        x, y, w, h,
        type,
        hp: 85,
        broken: false,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 0,

        // Neue dauerhafte Schäden
        crackLines: [],
        chips: []
    });
}



function addDamageMarks(part, hitX, hitY) {

    // Trefferposition innerhalb des Bauteils
    const localX = Math.max(8, Math.min(part.w - 8, hitX - part.x));
    const localY = Math.max(8, Math.min(part.h - 8, hitY - part.y));

    // Mehrere lange Risse in verschiedene Richtungen
    const rayCount = 6 + Math.floor(Math.random() * 4);

    for (let i = 0; i < rayCount; i++) {

        const angle = (Math.PI * 2 / rayCount) * i
                    + (Math.random() - 0.5) * 0.5;

        const length = 35 + Math.random() * 65;

        const points = [
            { x: localX, y: localY }
        ];

        let px = localX;
        let py = localY;

        for (let j = 0; j < 3; j++) {

            const distance = length / 3;

            px += Math.cos(angle + (Math.random() - 0.5) * 0.5) * distance;
            py += Math.sin(angle + (Math.random() - 0.5) * 0.5) * distance;

            px = Math.max(2, Math.min(part.w - 2, px));
            py = Math.max(2, Math.min(part.h - 2, py));

            points.push({ x: px, y: py });
        }

        part.crackLines.push(points);

        // Zusätzliche Seitenrisse
        if (Math.random() < 0.85) {

            const middle = points[1];

            part.crackLines.push([
                middle,
                {
                    x: Math.max(2, Math.min(part.w - 2,
                        middle.x + (Math.random() - 0.5) * 55)),
                    y: Math.max(2, Math.min(part.h - 2,
                        middle.y + (Math.random() - 0.5) * 55))
                }
            ]);
        }
    }

    // Risse begrenzen
    if (part.crackLines.length > 100) {
        part.crackLines.splice(0, part.crackLines.length - 100);
    }

    // Ecken können weiterhin abplatzen
    if (Math.random() < 0.35) {

        const corners = [
            { x: 0, y: 0 },
            { x: part.w, y: 0 },
            { x: 0, y: part.h },
            { x: part.w, y: part.h }
        ];

        let nearest = 0;
        let shortest = Infinity;

        corners.forEach((corner, index) => {

            const distance = Math.hypot(
                localX - corner.x,
                localY - corner.y
            );

            if (distance < shortest) {
                shortest = distance;
                nearest = index;
            }
        });

        part.chips.push({
            corner: nearest,
            size: 15 + Math.random() * 25
        });

        createParticles(hitX, hitY, 8);
    }

    createSplinters(hitX, hitY, 5 + Math.floor(Math.random() * 6));
}




function drawDamageMarks(part, x, y) {

    ctx.save();

    // Verhindert, dass Risse außerhalb der Front erscheinen
    ctx.beginPath();
    ctx.rect(x, y, part.w, part.h);
    ctx.clip();

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Alle Risse zeichnen
    part.crackLines.forEach(points => {

        if (points.length < 2) return;

        // Dunkler, breiter Riss
        ctx.strokeStyle = "#292929";
        ctx.lineWidth = 4;

        ctx.beginPath();
        ctx.moveTo(x + points[0].x, y + points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(x + points[i].x, y + points[i].y);
        }

        ctx.stroke();

        // Helle Kante für einen plastischen Effekt
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.moveTo(x + points[0].x - 1, y + points[0].y - 1);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(x + points[i].x - 1, y + points[i].y - 1);
        }

        ctx.stroke();
    });

    ctx.restore();

    // Abgeplatzte Ecken wie bisher zeichnen
    part.chips.forEach(chip => {

        const s = chip.size;

        ctx.fillStyle = "#76502f";
        ctx.strokeStyle = "#3e3024";
        ctx.lineWidth = 2;

        ctx.beginPath();

        if (chip.corner === 0) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + s, y);
            ctx.lineTo(x + s * 0.65, y + s * 0.45);
            ctx.lineTo(x + s * 0.35, y + s);
        } else if (chip.corner === 1) {
            ctx.moveTo(x + part.w, y);
            ctx.lineTo(x + part.w - s, y);
            ctx.lineTo(x + part.w - s * 0.65, y + s * 0.45);
            ctx.lineTo(x + part.w - s * 0.35, y + s);
        } else if (chip.corner === 2) {
            ctx.moveTo(x, y + part.h);
            ctx.lineTo(x + s, y + part.h);
            ctx.lineTo(x + s * 0.65, y + part.h - s * 0.45);
            ctx.lineTo(x + s * 0.35, y + part.h - s);
        } else {
            ctx.moveTo(x + part.w, y + part.h);
            ctx.lineTo(x + part.w - s, y + part.h);
            ctx.lineTo(x + part.w - s * 0.65, y + part.h - s * 0.45);
            ctx.lineTo(x + part.w - s * 0.35, y + part.h - s);
        }

        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    });
}




// Zusätzliche Holzsplitter
function createSplinters(x, y, amount) {

    for (let i = 0; i < amount; i++) {

        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 16,
            vy: -Math.random() * 12 - 2,
            life: 45 + Math.random() * 25,
            size: 3 + Math.random() * 6,
            color: Math.random() < 0.5 ? "#a87945" : "#d5b17b"
        });
    }
}



// Hintergrund zeichnen
function drawBackground() {

    ctx.fillStyle = "#b6b6b6";
    ctx.fillRect(0, 0, W, H);

    // Wandfliesen
    ctx.strokeStyle = "#999";
    ctx.lineWidth = 2;

    for (let x = 0; x < W; x += 100) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 290);
        ctx.stroke();
    }

    for (let y = 0; y < 290; y += 70) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }

    // Boden
    ctx.fillStyle = "#777";
    ctx.fillRect(0, 475, W, 85);

    ctx.strokeStyle = "#555";

    for (let x = 0; x < W; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, 475);
        ctx.lineTo(x - 40, 560);
        ctx.stroke();
    }
}

// Küche zeichnen
function drawKitchen() {

    // Gesamter Küchenblock
    ctx.fillStyle = "#eeeeee";
    ctx.fillRect(40, 145, 790, 325);

    // Arbeitsplattenunterbau
    ctx.fillStyle = "#999";
    ctx.fillRect(40, 270, 790, 12);

    // Arbeitsplatte
    ctx.fillStyle = "#777";
    ctx.fillRect(35, 278, 800, 28);

    ctx.fillStyle = "#aaa";
    ctx.fillRect(35, 278, 800, 8);

    // Sockel
    ctx.fillStyle = "#555";
    ctx.fillRect(45, 465, 780, 15);

    // Alle Einzelteile zeichnen
    parts.forEach(part => {

        if (part.broken && part.y > H + 100) return;

        ctx.save();

        ctx.translate(
            part.x + part.w / 2,
            part.y + part.h / 2
        );

        ctx.rotate(part.angle);

        const x = -part.w / 2;
        const y = -part.h / 2;



        if (part.type === "fridge") {

            // Kühlschranktür
            ctx.fillStyle = "#eeeeee";
            ctx.fillRect(x, y, part.w, part.h);

            ctx.strokeStyle = "#888";
            ctx.lineWidth = 5;
            ctx.strokeRect(x, y, part.w, part.h);

            // Langer Griff
            ctx.fillStyle = "#666";
            ctx.fillRect(
                x + (part.x < 120 ? part.w - 14 : 7),
                y + 45,
                7,
                85
            );

            // Gefrierfach-Markierung
            ctx.strokeStyle = "#aaa";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, y + 95);
            ctx.lineTo(x + part.w, y + 95);
            ctx.stroke();

        } else if (part.type === "dishwasher") {

            // Spülmaschinenfront
            ctx.fillStyle = "#d9d9d9";
            ctx.fillRect(x, y, part.w, part.h);

            ctx.strokeStyle = "#888";
            ctx.lineWidth = 5;
            ctx.strokeRect(x, y, part.w, part.h);

            // Bedienfeld
            ctx.fillStyle = "#444";
            ctx.fillRect(x + 8, y + 8, part.w - 16, 22);

            // Griff
            ctx.fillStyle = "#666";
            ctx.fillRect(x + 40, y + 38, 60, 8);

        } else if (part.type === "oven") {

            // Backofen
            ctx.fillStyle = "#333";
            ctx.fillRect(x, y, part.w, part.h);

            ctx.fillStyle = "#777";
            ctx.fillRect(x + 8, y + 8, part.w - 16, 20);

            ctx.fillStyle = "#111";
            ctx.fillRect(x + 12, y + 35, part.w - 24, 75);

            ctx.strokeStyle = "#aaa";
            ctx.lineWidth = 4;
            ctx.strokeRect(x + 12, y + 35, part.w - 24, 75);

            // Ofenglas
            if (ovenDamage > 0) {

                ctx.strokeStyle = "#ddd";
                ctx.lineWidth = 2;

                for (let i = 0; i < ovenDamage; i++) {
                    ctx.beginPath();
                    ctx.moveTo(x + 25 + i * 15, y + 45);
                    ctx.lineTo(x + 45 + i * 12, y + 90);
                    ctx.lineTo(x + 65 + i * 8, y + 75);
                    ctx.stroke();
                }
            }

        } else {

            // Türen und Schubladen
            const color = part.type === "drawer"
                ? "#d2d2d2"
                : "#f2f2f2";

            ctx.fillStyle = color;
            ctx.fillRect(x, y, part.w, part.h);

            ctx.strokeStyle = "#888";
            ctx.lineWidth = 5;
            ctx.strokeRect(x, y, part.w, part.h);

            // Griffe
            ctx.fillStyle = "#777";

            if (part.type === "drawer") {

                ctx.fillRect(
                    x + part.w / 2 - 22,
                    y + 10,
                    44,
                    7
                );

            } else {

                ctx.fillRect(
                    x + part.w - 15,
                    y + part.h / 2 - 18,
                    7,
                    36
                );
            }
        }
        drawDamageMarks(part, x, y);
        // Kratzer auf beschädigten Teilen
        if (part.hp < 28 && !part.broken) {

            ctx.strokeStyle = "#555";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(x + 20, y + 20);
            ctx.lineTo(x + 45, y + 45);
            ctx.lineTo(x + 35, y + 65);
            ctx.stroke();
        }

        ctx.restore();
    });
}

// Hammer zeichnen
function drawHammer() {

    ctx.save();

    ctx.translate(hammer.x, hammer.y);

    const angle = hammer.swing > 0
        ? -0.8
        : -0.45;

    ctx.rotate(angle);

    // Griff
    ctx.fillStyle = "#8b4513";
    ctx.fillRect(-5, 0, 12, 65);

    // Hammerkopf
    ctx.fillStyle = "#555";
    ctx.fillRect(-28, -12, 55, 22);

    ctx.fillStyle = "#888";
    ctx.fillRect(-28, -12, 55, 7);

    ctx.restore();
}

// Partikel
function createParticles(x, y, amount = 12) {

    for (let i = 0; i < amount; i++) {

        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 12,
            vy: -Math.random() * 10 - 2,
            life: 60,
            size: Math.random() * 9 + 3
        });
    }
}

// Partikel aktualisieren
function updateParticles() {

    particles.forEach(p => {

        p.x += p.vx;
        p.y += p.vy;

        p.vy += 0.35;
        p.life--;

        ctx.fillStyle = p.color || "#8b4513";

        ctx.globalAlpha = Math.max(0, p.life / 60);

        ctx.fillRect(
            p.x,
            p.y,
            p.size,
            p.size
        );

        ctx.globalAlpha = 1;
    });

    particles = particles.filter(p => p.life > 0);
}

// Treffer erkennen
function findPart(x, y) {

    return parts.find(part => {

        if (part.broken) return false;

        return (
            x >= part.x &&
            x <= part.x + part.w &&
            y >= part.y &&
            y <= part.y + part.h
        );

    });
}

// Teil zerstören
function breakPart(part) {

    if (part.broken) return;

    part.broken = true;

    part.vx = (Math.random() - 0.5) * 15;
    part.vy = -Math.random() * 12 - 3;

    part.spin = (Math.random() - 0.5) * 0.2;

    createParticles(
        part.x + part.w / 2,
        part.y + part.h / 2,
        20
    );
}

function checkKitchenDestroyed() {

    const allBroken = parts.every(part => part.broken);

    if (allBroken && !destroyed) {
        health = 0;
        destroyEverything();
        updateUI();
    }
}

// Küche treffen
function hitKitchen(x, y) {

    if (destroyed) return;

    const part = findPart(x, y);

    if (!part) return;

    hits++;

    // Zufälliger Schaden zwischen 25 und 30
    let currentDamage = Math.floor(Math.random() * 11) + 25;

    // Gesamtküche beschädigen
    health = Math.max(0, health - currentDamage);
    damage += currentDamage;

    // Küchenteil bekommt denselben Schaden
    part.hp -= currentDamage;

    // Risse und abgeplatzte Ecken erzeugen
    addDamageMarks(part, x, y);

    // Backofen beschädigen
    if (part.type === "oven") {
        ovenDamage++;
    }

    // Arbeitsplatte bekommt Risse
    if (Math.random() < 0.5) {
        cracks = Math.min(5, cracks + 1);
    }

    // Bauteil zerstören
    if (part.hp <= 0) {
        breakPart(part);
    }

    // Trefferpartikel
    createParticles(x, y, 10);

    // Hammer schwingen
    hammer.swing = 1;

    // Zufällige Nachricht
    const msg = messages[
        Math.floor(Math.random() * messages.length)
    ];

    document.getElementById("message").textContent =
        msg + " -" + currentDamage + " HP";

    updateUI();

    // Prüfen, ob die Küche komplett zerstört ist
    if (health <= 0 || parts.every(part => part.broken)) {

        health = 0;
        destroyEverything();
        updateUI();
        return;
    }
}

function destroyEverything() {

    if (destroyed) return;

    destroyed = true;
    health = 0;

    parts.forEach(part => {

        if (!part.broken) {
            breakPart(part);
        }
    });

    createParticles(450, 300, 100);

    document.getElementById("message").textContent =
        "💀 TOTALSCHADEN! DIE KNOXHULT IST VERNICHTET!";

    updateUI();
}

// Physik
function updatePhysics() {

    parts.forEach(part => {

        if (!part.broken) return;

        part.x += part.vx;
        part.y += part.vy;

        part.vy += 0.45;

        part.angle += part.spin;

        // Boden
        if (part.y + part.h > 475) {

            part.y = 475 - part.h;

            part.vy *= -0.35;
            part.vx *= 0.8;
            part.spin *= 0.8;
        }
    });

    if (hammer.swing > 0) {
        hammer.swing -= 0.15;
    }
}

// Oberfläche aktualisieren
function updateUI() {

    document.getElementById("healthText").textContent =
        health;

    document.getElementById("hits").textContent = hits;

    document.getElementById("damage").textContent = damage;

    const bar = document.getElementById("healthBar");

    const percentage = (health / 1000) * 100;

    bar.style.width = percentage + "%";

    if (percentage <= 30) {
        bar.style.background = "#ff1744";
    } else if (percentage <= 60) {
        bar.style.background = "#ff9800";
    } else {
        bar.style.background = "#00c853";
    }
}

// Spielschleife
function gameLoop() {

    drawBackground();

    drawKitchen();

    updatePhysics();

    updateParticles();

    drawHammer();

    requestAnimationFrame(gameLoop);
}

// Maus und Touch
function getPosition(event) {

    const rect = canvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) * W / rect.width,
        y: (event.clientY - rect.top) * H / rect.height
    };
}

canvas.addEventListener("pointermove", event => {

    const pos = getPosition(event);

    hammer.x = pos.x;
    hammer.y = pos.y;
});

canvas.addEventListener("pointerdown", event => {

    event.preventDefault();

    const pos = getPosition(event);

    hammer.x = pos.x;
    hammer.y = pos.y;

    hitKitchen(pos.x, pos.y);
});

// Neu starten
document.getElementById("resetButton").addEventListener(
    "click",
    buildKitchen
);

// Los geht's!
buildKitchen();
gameLoop();
