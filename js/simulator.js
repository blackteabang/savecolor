/* 다름색 시각 체험
   적색약·녹색약·청색약: Machado, Oliveira, Fernandes 2009, Table 1.
   행렬은 선형 sRGB에 적용하고, 0.1 간격 사이를 직선 보간한다.
   적녹색약은 같은 강도의 적색약·녹색약 행렬을 평균한다. 화면에서는 청색약을 고르지 않는다.
   전색맹은 논문 범위 밖이라 상대 휘도로 섞는다.
   https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html
*/
(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof document !== 'undefined') {
        if (document.getElementById('cam-start')) api.initPage();
        else if (document.getElementById('home-scene-grid')) api.paintHomeScenes();
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    const SCENE_W = 1200;
    const SCENE_H = 750;
    const MAX_EDGE = 1280;
    const TYPE_LABEL = {
        protan: '적색약',
        deutan: '녹색약',
        rg: '적녹색약',
        achroma: '전색맹'
    };
    const TYPE_NOTE = {
        protan: '적색약은 긴 파장을 맡는 원뿔세포가 약할 때 나타납니다. 빨강이 어둡고 탁해지고, 초록과 구분하기 어려워집니다. 100%는 적색맹에 가깝습니다.',
        deutan: '녹색약은 가장 흔한 유형입니다. 빨강과 초록이 비슷한 황갈색으로 모입니다. 100%는 녹색맹에 가깝습니다.',
        rg: '적녹색약은 빨강과 초록을 함께 구분하기 어려운 시선입니다. 적색약과 녹색약의 중간으로 보여 줍니다.',
        achroma: '전색맹은 색 자체를 거의 느끼지 못하고 밝기 차이로 세상을 봅니다. 매우 드문 유형이라, 이 슬라이더는 적록·청황 행렬 대신 밝기로 섞어 보여 줍니다.'
    };

    const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const MATRICES = {
        protan: [
            IDENTITY,
            [0.856167, 0.182038, -0.038205, 0.029342, 0.955115, 0.015544, -0.002880, -0.001563, 1.004443],
            [0.734766, 0.334872, -0.069637, 0.051840, 0.919198, 0.028963, -0.004928, -0.004209, 1.009137],
            [0.630323, 0.465641, -0.095964, 0.069181, 0.890046, 0.040773, -0.006308, -0.007724, 1.014032],
            [0.539009, 0.579343, -0.118352, 0.082546, 0.866121, 0.051332, -0.007136, -0.011959, 1.019095],
            [0.458064, 0.679578, -0.137642, 0.092785, 0.846313, 0.060902, -0.007494, -0.016807, 1.024301],
            [0.385450, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.022190, 1.029632],
            [0.319627, 0.849633, -0.169261, 0.106241, 0.815969, 0.077790, -0.007025, -0.028051, 1.035076],
            [0.259411, 0.923008, -0.182420, 0.110296, 0.804340, 0.085364, -0.006276, -0.034346, 1.040622],
            [0.203876, 0.990338, -0.194214, 0.112975, 0.794542, 0.092483, -0.005222, -0.041043, 1.046265],
            [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998]
        ],
        deutan: [
            IDENTITY,
            [0.866435, 0.177704, -0.044139, 0.049567, 0.939063, 0.011370, -0.003453, 0.007233, 0.996220],
            [0.760729, 0.319078, -0.079807, 0.090568, 0.889315, 0.020117, -0.006027, 0.013325, 0.992702],
            [0.675425, 0.433850, -0.109275, 0.125303, 0.847755, 0.026942, -0.007950, 0.018572, 0.989378],
            [0.605511, 0.528560, -0.134071, 0.155318, 0.812366, 0.032316, -0.009376, 0.023176, 0.986200],
            [0.547494, 0.607765, -0.155259, 0.181692, 0.781742, 0.036566, -0.010410, 0.027275, 0.983136],
            [0.498864, 0.674741, -0.173604, 0.205199, 0.754872, 0.039929, -0.011131, 0.030969, 0.980162],
            [0.457771, 0.731899, -0.189670, 0.226409, 0.731012, 0.042579, -0.011595, 0.034333, 0.977261],
            [0.422823, 0.781057, -0.203881, 0.245752, 0.709602, 0.044646, -0.011843, 0.037423, 0.974421],
            [0.392952, 0.823610, -0.216562, 0.263559, 0.690210, 0.046232, -0.011910, 0.040281, 0.971630],
            [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881]
        ],
        tritan: [
            IDENTITY,
            [0.926670, 0.092514, -0.019184, 0.021191, 0.964503, 0.014306, 0.008437, 0.054813, 0.936750],
            [0.895720, 0.133330, -0.029050, 0.029997, 0.945400, 0.024603, 0.013027, 0.104707, 0.882266],
            [0.905871, 0.127791, -0.033662, 0.026856, 0.941251, 0.031893, 0.013410, 0.148296, 0.838294],
            [0.948035, 0.089490, -0.037526, 0.014364, 0.946792, 0.038844, 0.010853, 0.193991, 0.795156],
            [1.017277, 0.027029, -0.044306, -0.006113, 0.958479, 0.047634, 0.006379, 0.248708, 0.744913],
            [1.104996, -0.046633, -0.058363, -0.032137, 0.971635, 0.060503, 0.001336, 0.317922, 0.680742],
            [1.193214, -0.109812, -0.083402, -0.058496, 0.979410, 0.079086, -0.002346, 0.403492, 0.598854],
            [1.257728, -0.139648, -0.118081, -0.078003, 0.975409, 0.102594, -0.003316, 0.501214, 0.502102],
            [1.278864, -0.125333, -0.153531, -0.084748, 0.957674, 0.127074, -0.000989, 0.601151, 0.399838],
            [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900]
        ]
    };

    const TO_LINEAR = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
        const c = i / 255;
        TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    const FROM_N = 4096;
    const FROM_LINEAR = new Uint8ClampedArray(FROM_N + 1);
    for (let i = 0; i <= FROM_N; i++) {
        const c = i / FROM_N;
        const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
        FROM_LINEAR[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }

    function linearToSrgb(c) {
        if (c <= 0) return 0;
        if (c >= 1) return 255;
        let i = (c * FROM_N + 0.5) | 0;
        if (i < 0) i = 0;
        if (i > FROM_N) i = FROM_N;
        return FROM_LINEAR[i];
    }

    function matrixFor(type, severity) {
        if (type === 'rg') {
            const protan = matrixFor('protan', severity);
            const deutan = matrixFor('deutan', severity);
            const blended = new Float32Array(9);
            for (let i = 0; i < 9; i++) blended[i] = (protan[i] + deutan[i]) * 0.5;
            return blended;
        }
        const table = MATRICES[type];
        const clamped = Math.max(0, Math.min(100, severity));
        const lo = Math.floor(clamped / 10);
        const hi = Math.min(10, lo + 1);
        const frac = (clamped - lo * 10) / 10;
        const a = table[lo];
        const b = table[hi];
        const m = new Float32Array(9);
        for (let i = 0; i < 9; i++) m[i] = a[i] + (b[i] - a[i]) * frac;
        return m;
    }

    function buildLinear(data) {
        const lin = new Float32Array((data.length / 4) * 3);
        for (let p = 0, i = 0; i < data.length; i += 4, p += 3) {
            lin[p] = TO_LINEAR[data[i]];
            lin[p + 1] = TO_LINEAR[data[i + 1]];
            lin[p + 2] = TO_LINEAR[data[i + 2]];
        }
        return lin;
    }

    function renderLinear(lin, w, h, type, severity, alpha) {
        const out = new Uint8ClampedArray(w * h * 4);
        const achroma = type === 'achroma';
        const m = achroma ? null : matrixFor(type, severity);
        const s = severity / 100;
        for (let p = 0, i = 0; p < lin.length; p += 3, i += 4) {
            const rl = lin[p];
            const gl = lin[p + 1];
            const bl = lin[p + 2];
            let R;
            let G;
            let B;
            if (achroma) {
                const y = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl;
                R = rl + (y - rl) * s;
                G = gl + (y - gl) * s;
                B = bl + (y - bl) * s;
            } else {
                R = rl * m[0] + gl * m[1] + bl * m[2];
                G = rl * m[3] + gl * m[4] + bl * m[5];
                B = rl * m[6] + gl * m[7] + bl * m[8];
            }
            out[i] = linearToSrgb(R);
            out[i + 1] = linearToSrgb(G);
            out[i + 2] = linearToSrgb(B);
            out[i + 3] = alpha ? alpha[i + 3] : 255;
        }
        return out;
    }

    function applyLinearPixel(r, g, b, type, severity) {
        if (severity <= 0) return [r, g, b];
        const lin = new Float32Array([TO_LINEAR[r], TO_LINEAR[g], TO_LINEAR[b]]);
        const out = renderLinear(lin, 1, 1, type, severity, null);
        return [out[0], out[1], out[2]];
    }

    function rr(ctx, x, y, w, h, r) {
        const radius = Math.max(0, Math.min(r, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    let drawCompact = false;

    function text(ctx, str, x, y, opt) {
        if (drawCompact) return;
        const o = opt || {};
        ctx.save();
        ctx.fillStyle = o.color || '#111827';
        ctx.font = (o.weight || 700) + ' ' + (o.size || 24) + 'px Pretendard, "Noto Sans KR", sans-serif';
        ctx.textAlign = o.align || 'left';
        ctx.textBaseline = o.base || 'top';
        ctx.fillText(str, x, y);
        ctx.restore();
    }

    function drawSteak(ctx, x, y, color, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, 150, 92, -0.35, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-70, -16);
        ctx.quadraticCurveTo(0, 12, 84, -6);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.38)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-78, -6);
        ctx.lineTo(72, 38);
        ctx.moveTo(-46, -38);
        ctx.lineTo(102, 10);
        ctx.stroke();
        ctx.restore();
    }

    function drawParkedCar(ctx, x, y, w, h, body) {
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h * 0.92, w * 0.4, h * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        rr(ctx, x + w * 0.16, y, w * 0.68, h * 0.46, 18);
        ctx.fillStyle = body;
        ctx.fill();
        rr(ctx, x, y + h * 0.3, w, h * 0.52, 20);
        ctx.fillStyle = body;
        ctx.fill();
        rr(ctx, x + w * 0.22, y + h * 0.08, w * 0.56, h * 0.28, 12);
        ctx.fillStyle = '#dbeafe';
        ctx.fill();
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(x + w * 0.48, y + h * 0.1, 5, h * 0.24);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(x + w * 0.22, y + h * 0.8, h * 0.13, 0, Math.PI * 2);
        ctx.arc(x + w * 0.78, y + h * 0.8, h * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(x + w * 0.12, y + h * 0.52, 7, 0, Math.PI * 2);
        ctx.arc(x + w * 0.88, y + h * 0.52, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawParkingLed(ctx, x, y, vacant) {
        const core = vacant ? '#22C55E' : '#EF4444';
        const deep = vacant ? '#16A34A' : '#DC2626';
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - 5, 78, 10, y - 108);
        rr(ctx, x - 42, y - 34, 84, 68, 16);
        ctx.fillStyle = '#020617';
        ctx.fill();
        const glow = ctx.createRadialGradient(x, y, 8, x, y, 78);
        glow.addColorStop(0, core);
        glow.addColorStop(0.4, vacant ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 78, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fillStyle = core;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = deep;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - 7, y - 7, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();
    }

    function drawParking(ctx, w, h) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);

        const ceiling = ctx.createLinearGradient(0, 0, 0, 210);
        ceiling.addColorStop(0, '#020617');
        ceiling.addColorStop(1, '#1e293b');
        ctx.fillStyle = ceiling;
        ctx.fillRect(0, 0, w, 210);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 196, w, 16);
        ctx.fillStyle = '#475569';
        for (let i = 0; i < 5; i++) {
            rr(ctx, 90 + i * 220, 28, 120, 14, 4);
            ctx.fill();
        }

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 212, w, 150);
        function pillar(x) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(x, 212, 70, 430);
            ctx.fillStyle = '#334155';
            ctx.fillRect(x + 12, 212, 12, 430);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x + 8, 430, 54, 18);
        }
        pillar(28);
        pillar(w - 98);

        const floor = ctx.createLinearGradient(0, 350, 0, h);
        floor.addColorStop(0, '#334155');
        floor.addColorStop(1, '#111827');
        ctx.fillStyle = floor;
        ctx.fillRect(0, 350, w, h - 350);

        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.moveTo(250, 350);
        ctx.lineTo(950, 350);
        ctx.lineTo(1080, h);
        ctx.lineTo(120, h);
        ctx.closePath();
        ctx.fill();

        const bays = [
            { vacant: false, car: '#2563eb' },
            { vacant: true, car: null },
            { vacant: false, car: '#cbd5e1' },
            { vacant: true, car: null }
        ];
        bays.forEach(function (bay, i) {
            const near = 168 + i * 216;
            const far = 198 + i * 200;
            ctx.fillStyle = bay.vacant ? '#475569' : '#3f4b5c';
            ctx.beginPath();
            ctx.moveTo(far, 368);
            ctx.lineTo(far + 176, 368);
            ctx.lineTo(near + 196, 700);
            ctx.lineTo(near, 700);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(far, 368);
            ctx.lineTo(near, 700);
            ctx.moveTo(far + 176, 368);
            ctx.lineTo(near + 196, 700);
            ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(near + 18, 686);
            ctx.lineTo(near + 178, 686);
            ctx.stroke();
            if (bay.car) drawParkedCar(ctx, near + 28, 455, 150, 190, bay.car);
            drawParkingLed(ctx, 255 + i * 230, 128, bay.vacant);
        });
    }

    function drawSubway(ctx, w, h) {
        ctx.fillStyle = '#f6f1e7';
        ctx.fillRect(0, 0, w, h);
        text(ctx, '다름시 지하철', 48, 28, { size: 40, weight: 800 });
        text(ctx, '실존하는 노선도가 아닌, 이 페이지용 예시입니다.', 48, 80, { size: 22, weight: 600, color: '#57534e' });

        function line(color, points, name, labelAt) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 18;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(points[0][0], points[0][1]);
            for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
            ctx.stroke();
            text(ctx, name, labelAt[0], labelAt[1], { size: 22, weight: 800, color: color });
        }
        line('#E10600', [[90, 250], [1100, 250]], '1호선', [90, 200]);
        line('#1B9E3E', [[90, 400], [1100, 400]], '2호선', [90, 350]);
        line('#F08C00', [[140, 560], [1060, 190]], '3호선', [140, 575]);
        line('#0055AA', [[640, 160], [640, 620]], '4호선', [660, 150]);
        line('#7A4E2D', [[180, 560], [1020, 560]], '5호선', [860, 575]);

        [[220, 250], [640, 250], [980, 250], [220, 400], [640, 400], [980, 400], [640, 560]].forEach(function (p) {
            ctx.beginPath();
            ctx.arc(p[0], p[1], 11, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#111827';
            ctx.stroke();
        });
        text(ctx, '하늘', 200, 258, { size: 18, weight: 700 });
        text(ctx, '시청', 656, 258, { size: 18, weight: 700 });
        text(ctx, '강변', 960, 258, { size: 18, weight: 700 });
        text(ctx, '시장', 200, 408, { size: 18, weight: 700 });
        text(ctx, '공원', 960, 408, { size: 18, weight: 700 });

        const legend = [['#E10600', '1호선'], ['#1B9E3E', '2호선'], ['#F08C00', '3호선'], ['#0055AA', '4호선'], ['#7A4E2D', '5호선']];
        legend.forEach(function (item, i) {
            const x = 48 + i * 220;
            rr(ctx, x, 670, 28, 28, 6);
            ctx.fillStyle = item[0];
            ctx.fill();
            text(ctx, item[1], x + 38, 672, { size: 22, weight: 800 });
        });
    }

    function drawMeat(ctx, w, h) {
        ctx.fillStyle = '#d6c2a4';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#c4ae90';
        for (let y = 40; y < h; y += 28) {
            ctx.fillRect(0, y, w, 2);
        }
        text(ctx, '같은 불판 위의 고기', 48, 28, { size: 40, weight: 800 });
        function plate(cx, color, label) {
            ctx.beginPath();
            ctx.ellipse(cx, 400, 230, 150, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.lineWidth = 10;
            ctx.strokeStyle = '#e5e7eb';
            ctx.stroke();
            drawSteak(ctx, cx, 390, color, 1);
            text(ctx, label, cx, 590, { size: 30, weight: 800, align: 'center' });
        }
        plate(330, '#C62828', 'A. 덜 익은 고기');
        plate(880, '#6D4C41', 'B. 익은 고기');
    }

    function drawCharger(ctx, w, h) {
        ctx.fillStyle = '#e7e5e4';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d6d3d1';
        ctx.fillRect(0, 600, w, 150);
        text(ctx, '책상 위 충전기', 48, 32, { size: 40, weight: 800 });
        text(ctx, '불의 위치와 크기는 같고, 색만 다릅니다.', 48, 86, { size: 22, weight: 600, color: '#44403c' });
        function brick(x, led, title, sub) {
            rr(ctx, x, 180, 360, 230, 26);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#cbd5e1';
            ctx.stroke();
            ctx.strokeStyle = '#374151';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(x + 64, 410);
            ctx.bezierCurveTo(x + 64, 470, x + 20, 500, x + 18, 575);
            ctx.stroke();
            const g = ctx.createRadialGradient(x + 180, 270, 6, x + 180, 270, 78);
            g.addColorStop(0, led);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x + 180, 270, 78, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 180, 270, 28, 0, Math.PI * 2);
            ctx.fillStyle = led;
            ctx.fill();
            text(ctx, title, x + 180, 450, { size: 30, weight: 800, align: 'center' });
            text(ctx, sub, x + 180, 492, { size: 22, weight: 700, color: '#44403c', align: 'center' });
        }
        brick(140, '#FF2A2A', '충전 중', '빨간 불');
        brick(700, '#22C55E', '충전 완료', '초록 불');
    }

    function drawSheet(ctx, w, h) {
        ctx.fillStyle = '#eef2f7';
        ctx.fillRect(0, 0, w, h);
        rr(ctx, 36, 28, w - 72, h - 56, 20);
        ctx.fillStyle = '#fff';
        ctx.fill();
        text(ctx, '가계부 예시', 68, 52, { size: 36, weight: 800 });
        text(ctx, '빨간 글씨는 지출, 초록 글씨는 수입입니다. 오른쪽 동그라미는 색만 있습니다.', 68, 104, { size: 20, weight: 600, color: '#4b5563' });

        const rows = [
            { name: '월급', amount: '+2,400,000', color: '#188038', dot: true },
            { name: '월세', amount: '-650,000', color: '#D00000', dot: true },
            { name: '식비', amount: '-320,000', color: '#D00000', dot: true },
            { name: '이자', amount: '+40,000', color: '#188038', dot: true },
            { name: '잔액', amount: '1,470,000', color: '#111827', dot: false }
        ];
        const top = 168;
        const rowH = 86;
        const x0 = 68;
        const tableW = w - 136;
        ctx.fillStyle = '#0055AA';
        ctx.fillRect(x0, top, tableW, rowH);
        text(ctx, '항목', x0 + 28, top + 28, { size: 24, weight: 800, color: '#fff' });
        text(ctx, '금액', x0 + 420, top + 28, { size: 24, weight: 800, color: '#fff' });
        text(ctx, '표시', x0 + tableW - 150, top + 28, { size: 24, weight: 800, color: '#fff' });
        rows.forEach(function (row, i) {
            const y = top + (i + 1) * rowH;
            ctx.fillStyle = i % 2 ? '#f8fafc' : '#ffffff';
            ctx.fillRect(x0, y, tableW, rowH);
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 2;
            ctx.strokeRect(x0 + 1, y + 1, tableW - 2, rowH - 2);
            text(ctx, row.name, x0 + 28, y + 26, { size: 28, weight: 700 });
            text(ctx, row.amount, x0 + 420, y + 24, { size: 30, weight: 800, color: row.color });
            if (row.dot) {
                ctx.beginPath();
                ctx.arc(x0 + tableW - 100, y + rowH / 2, 16, 0, Math.PI * 2);
                ctx.fillStyle = row.color;
                ctx.fill();
            }
        });
    }

    const BOARD_GREEN = '#2E7D32';
    const BOARD_RED = '#D32F2F';
    const BOARD_MAGENTA = '#D81B60';
    const TILE_GREEN = '#4CAF50';
    const TILE_RED = '#EF5350';
    const TILE_MAGENTA = '#E91E63';

    function drawMeeple(ctx, x, y, color, scale) {
        const s = scale || 1;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = 'rgba(15,23,42,0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 46, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, -28, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-13, -16);
        ctx.lineTo(13, -16);
        ctx.lineTo(18, 8);
        ctx.lineTo(30, 18);
        ctx.lineTo(24, 42);
        ctx.lineTo(8, 42);
        ctx.lineTo(6, 22);
        ctx.lineTo(-6, 22);
        ctx.lineTo(-8, 42);
        ctx.lineTo(-24, 42);
        ctx.lineTo(-30, 18);
        ctx.lineTo(-18, 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-5, -32, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fill();
        ctx.restore();
    }

    function drawBoardgame(ctx, w, h) {
        const wall = ctx.createLinearGradient(0, 0, 0, 210);
        wall.addColorStop(0, '#efe6d6');
        wall.addColorStop(1, '#e2d3bb');
        ctx.fillStyle = wall;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#d7c4a4';
        ctx.fillRect(0, 168, w, h - 168);
        ctx.fillStyle = '#cbb892';
        for (let y = 188; y < h; y += 26) ctx.fillRect(0, y, w, 2);

        text(ctx, '보드게임 카페', 48, 28, { size: 40, weight: 800 });
        text(ctx, '말과 칸은 모두 같은 모양이고, 초록·자주·빨강 색만 다릅니다.', 48, 86, { size: 22, weight: 600, color: '#44403c' });

        function mug(x, y, body) {
            ctx.fillStyle = 'rgba(15,23,42,0.16)';
            ctx.beginPath();
            ctx.ellipse(x + 28, y + 62, 30, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            rr(ctx, x, y, 56, 58, 12);
            ctx.fillStyle = body;
            ctx.fill();
            ctx.strokeStyle = body;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.arc(x + 62, y + 28, 14, -1.1, 1.1);
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(x + 28, y + 10, 20, 7, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        mug(980, 40, '#0055AA');
        mug(1060, 52, '#FFD700');

        const boardX = 48;
        const boardY = 148;
        const boardW = 760;
        const boardH = 548;
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        rr(ctx, boardX + 10, boardY + 14, boardW, boardH, 28);
        ctx.fill();
        rr(ctx, boardX, boardY, boardW, boardH, 28);
        ctx.fillStyle = '#6b4a2b';
        ctx.fill();
        rr(ctx, boardX + 22, boardY + 22, boardW - 44, boardH - 44, 18);
        ctx.fillStyle = '#f3e6cf';
        ctx.fill();

        const tiles = [
            [TILE_GREEN, TILE_RED, TILE_MAGENTA, TILE_GREEN, TILE_RED],
            [TILE_MAGENTA, TILE_GREEN, TILE_RED, TILE_MAGENTA, TILE_GREEN],
            [TILE_RED, TILE_MAGENTA, TILE_GREEN, TILE_RED, TILE_MAGENTA],
            [TILE_GREEN, TILE_RED, TILE_MAGENTA, TILE_GREEN, TILE_RED]
        ];
        const cols = 5;
        const rows = 4;
        const gap = 10;
        const innerX = boardX + 40;
        const innerY = boardY + 40;
        const innerW = boardW - 80;
        const innerH = boardH - 80;
        const tileW = (innerW - gap * (cols - 1)) / cols;
        const tileH = (innerH - gap * (rows - 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = innerX + c * (tileW + gap);
                const y = innerY + r * (tileH + gap);
                rr(ctx, x, y, tileW, tileH, 12);
                ctx.fillStyle = tiles[r][c];
                ctx.fill();
            }
        }

        function tileCenter(c, r) {
            return {
                x: innerX + c * (tileW + gap) + tileW / 2,
                y: innerY + r * (tileH + gap) + tileH / 2 + 8
            };
        }
        const placed = [
            { c: 1, r: 0, color: BOARD_GREEN },
            { c: 3, r: 0, color: BOARD_MAGENTA },
            { c: 0, r: 1, color: BOARD_RED },
            { c: 2, r: 1, color: BOARD_GREEN },
            { c: 4, r: 1, color: BOARD_MAGENTA },
            { c: 1, r: 2, color: BOARD_RED },
            { c: 3, r: 2, color: BOARD_GREEN },
            { c: 0, r: 3, color: BOARD_MAGENTA },
            { c: 2, r: 3, color: BOARD_RED },
            { c: 4, r: 3, color: BOARD_GREEN }
        ];
        placed.forEach(function (piece) {
            const p = tileCenter(piece.c, piece.r);
            drawMeeple(ctx, p.x, p.y, piece.color, 0.92);
        });

        function sidePiece(x, y, color, label) {
            rr(ctx, x, y, 300, 148, 22);
            ctx.fillStyle = '#fffaf2';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#e7d7bc';
            ctx.stroke();
            drawMeeple(ctx, x + 78, y + 78, color, 1.18);
            text(ctx, label, x + 148, y + 58, { size: 30, weight: 800 });
        }
        sidePiece(848, 168, BOARD_GREEN, '초록 말');
        sidePiece(848, 336, BOARD_MAGENTA, '자주 말');
        sidePiece(848, 504, BOARD_RED, '빨간 말');
    }

    function drawChart(ctx, w, h) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        text(ctx, '이번 달 매출과 비용', 48, 32, { size: 40, weight: 800 });
        text(ctx, '범례가 색뿐이면 막대가 매출인지 비용인지 연결하기 어렵습니다.', 48, 88, { size: 22, weight: 600, color: '#4b5563' });
        rr(ctx, 48, 136, 28, 28, 4);
        ctx.fillStyle = '#D32F2F';
        ctx.fill();
        text(ctx, '비용', 86, 138, { size: 24, weight: 800 });
        rr(ctx, 200, 136, 28, 28, 4);
        ctx.fillStyle = '#2E7D32';
        ctx.fill();
        text(ctx, '매출', 238, 138, { size: 24, weight: 800 });

        const months = ['1월', '2월', '3월', '4월'];
        const cost = [42, 74, 50, 82];
        const sales = [70, 54, 86, 46];
        const baseY = 640;
        const topY = 210;
        const plotH = baseY - topY;
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 2;
        ctx.font = '600 18px Pretendard, "Noto Sans KR", sans-serif';
            ctx.fillStyle = '#374151';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            for (let g = 0; g <= 4; g++) {
            const y = baseY - (plotH * g) / 4;
            ctx.beginPath();
            ctx.moveTo(96, y);
            ctx.lineTo(w - 48, y);
            ctx.stroke();
            if (!drawCompact) ctx.fillText(String(g * 25), 84, y);
        }
        months.forEach(function (month, i) {
            const x = 150 + i * 250;
            const costH = (cost[i] / 100) * plotH;
            const salesH = (sales[i] / 100) * plotH;
            ctx.fillStyle = '#D32F2F';
            ctx.fillRect(x, baseY - costH, 70, costH);
            ctx.fillStyle = '#2E7D32';
            ctx.fillRect(x + 84, baseY - salesH, 70, salesH);
            text(ctx, month, x + 76, baseY + 16, { size: 24, weight: 800, align: 'center' });
        });
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(96, topY - 16);
        ctx.lineTo(96, baseY);
        ctx.lineTo(w - 48, baseY);
        ctx.stroke();
    }

    const SCENE_ALIAS = { traffic: 'parking' };

    function resolveSceneId(id) {
        if (!id) return id;
        return SCENE_ALIAS[id] || id;
    }

    const SCENES = [
        {
            id: 'parking',
            name: '주차장 빈자리 표시등',
            caption: '실내 주차장은 빈자리와 만차를 천장 LED의 초록과 빨강만으로 알려 주는 곳이 많습니다. 적록색약이 있으면 두 불이 거의 같은 색으로 보여, 통로를 달리며 빈자리를 찾기 어렵습니다. 파랑과 주황처럼 구분되는 색을 쓰거나, 아이콘과 글자를 함께 두면 누구든 알아볼 수 있습니다.',
            draw: drawParking
        },
        {
            id: 'boardgame',
            name: '보드게임 카페',
            caption: '보드게임 카페에서는 보드 바탕과 말의 색을 초록, 자주, 빨강처럼 색만으로 나누는 경우가 많습니다. 모양이나 무늬가 없으면 적록색약이 있는 사람은 어느 말이 어느 칸인지, 누구의 말인지 구분하기 어렵습니다. 말마다 다른 모양·기호·무늬를 두면 색과 함께 누구든 알아볼 수 있습니다.',
            draw: drawBoardgame
        },
        {
            id: 'subway',
            name: '지하철 노선도',
            caption: '빨강과 초록 노선이 비슷하면 호선 이름을 봐야 합니다.',
            draw: drawSubway
        },
        {
            id: 'meat',
            name: '구운 고기',
            caption: '덜 익은 고기와 익은 고기가 비슷해 보일 수 있습니다.',
            draw: drawMeat
        },
        {
            id: 'charger',
            name: '충전기 불',
            caption: '충전 중과 충전 완료는 불 색만 다릅니다.',
            draw: drawCharger
        },
        {
            id: 'sheet',
            name: '빨간 숫자',
            caption: '지출은 빨간 글씨, 수입은 초록 글씨입니다.',
            draw: drawSheet
        },
        {
            id: 'chart',
            name: '막대그래프',
            caption: '비용은 빨간 막대, 매출은 초록 막대입니다.',
            draw: drawChart
        }
    ];

    const QUESTIONS = [
        {
            kind: 'button',
            prompt: '어느 버튼이 빨간색인가요?',
            options: [
                { color: '#2E7D32', label: '초록' },
                { color: '#D32F2F', label: '빨강', correct: true },
                { color: '#EF6C00', label: '주황' },
                { color: '#6D4C41', label: '갈색' }
            ]
        },
        {
            kind: 'led',
            prompt: '충전이 끝났다는 초록 불은 어느 쪽인가요?',
            options: [
                { color: '#FDD835', label: '노랑' },
                { color: '#F44336', label: '빨강' },
                { color: '#43A047', label: '초록', correct: true },
                { color: '#E0E0E0', label: '흰색' }
            ]
        },
        {
            kind: 'number',
            prompt: '손실을 나타내는 빨간 숫자는 어느 칸인가요?',
            options: [
                { color: '#C62828', text: '-82,000', label: '빨간 숫자', correct: true },
                { color: '#212121', text: '-82,000', label: '검정 숫자' },
                { color: '#2E7D32', text: '-82,000', label: '초록 숫자' },
                { color: '#1565C0', text: '-82,000', label: '파란 숫자' }
            ]
        },
        {
            kind: 'meat',
            prompt: '덜 익은 붉은 고기는 어느 쪽인가요?',
            options: [
                { color: '#6D4C41', label: '익은 갈색' },
                { color: '#F3B7AE', label: '연한 분홍' },
                { color: '#3E2723', label: '짙게 탄 갈색' },
                { color: '#C62828', label: '덜 익은 붉은색', correct: true }
            ]
        },
        {
            kind: 'line',
            prompt: '파란색 노선은 어느 것인가요?',
            options: [
                { color: '#F08C00', label: '주황' },
                { color: '#0055AA', label: '파랑', correct: true },
                { color: '#E10600', label: '빨강' },
                { color: '#1B9E3E', label: '초록' }
            ]
        }
    ];

    function eul(word) {
        const ch = word.charCodeAt(word.length - 1);
        if (ch < 0xac00 || ch > 0xd7a3) return '을';
        return (ch - 0xac00) % 28 === 0 ? '를' : '을';
    }

    function paintChoice(canvas, question, opt) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(0, 0, w, h);
        if (question.kind === 'button') {
            rr(ctx, 28, 28, w - 56, h - 56, 18);
            ctx.fillStyle = opt.color;
            ctx.fill();
        } else if (question.kind === 'led') {
            rr(ctx, 78, 24, w - 156, h - 48, 16);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#cbd5e1';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, 22, 0, Math.PI * 2);
            ctx.fillStyle = opt.color;
            ctx.fill();
        } else if (question.kind === 'number') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(10, 10, w - 20, h - 20);
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 2;
            ctx.strokeRect(11, 11, w - 22, h - 22);
            text(ctx, opt.text, w / 2, h / 2 - 18, { size: 36, weight: 800, align: 'center', color: opt.color });
        } else if (question.kind === 'meat') {
            ctx.fillStyle = '#efe6d9';
            ctx.fillRect(0, 0, w, h);
            drawSteak(ctx, w / 2, h / 2 + 4, opt.color, 0.62);
        } else if (question.kind === 'line') {
            ctx.fillStyle = '#f6f1e7';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = opt.color;
            ctx.lineWidth = 22;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(24, h / 2);
            ctx.lineTo(w - 24, h / 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#111827';
            ctx.stroke();
        }
    }

    function initPage() {
        const state = { type: 'deutan', severity: 100, scene: null, userPhoto: false, camera: false, legacyScene: false };
        const HUB_TITLE = '약 150만 명이 보는 색을 카메라로 확인해 보세요';
        const CAMERA_TITLE = '사진을 찍어서 색약자가 보는 시선을 확인해보세요.';
        let cameraOn = false;
        let cameraStream = null;
        let liveRaf = 0;
        let liveBlocked = false;
        let liveGl = null;
        const quiz = { index: 0, correct: 0, answered: false };
        let cache = null;
        let split = 50;
        let booted = false;
        let dragging = false;
        let pointerId = null;
        let simFrame = 0;
        let simQueued = false;
        let quizTimer = 0;
        let resizeTick = 0;

        const stage = document.getElementById('stage');
        const viewOriginal = document.getElementById('view-original');
        const viewSim = document.getElementById('view-sim');
        const originalCtx = viewOriginal.getContext('2d', { willReadFrequently: true });
        const simCtx = viewSim.getContext('2d', { willReadFrequently: true });
        const quizOptions = document.getElementById('quiz-options');
        const quizFeedback = document.getElementById('quiz-feedback');
        const quizNext = document.getElementById('quiz-next');
        const sceneById = {};
        SCENES.forEach(function (scene) { sceneById[scene.id] = scene; });

        function announce(message) {
            const el = document.getElementById('live');
            el.textContent = '';
            window.setTimeout(function () { el.textContent = message; }, 30);
        }

        function updateNotes() {
            const quizSetting = document.getElementById('quiz-setting');
            if (quizSetting) quizSetting.textContent = TYPE_LABEL[state.type];
            document.querySelectorAll('.type').forEach(function (label) {
                const input = label.querySelector('input');
                label.classList.toggle('is-selected', input.value === state.type);
            });
        }

        function shareUrl() {
            const url = new URL(location.href);
            url.searchParams.set('type', state.type);
            url.searchParams.delete('severity');
            if (state.scene && !state.userPhoto && !state.camera) {
                url.searchParams.set('scene', state.scene);
                url.searchParams.delete('camera');
            } else if (state.camera || state.userPhoto) {
                url.searchParams.delete('scene');
                url.searchParams.set('camera', '1');
            } else {
                url.searchParams.delete('scene');
                url.searchParams.delete('camera');
            }
            url.hash = '';
            return url.toString();
        }

        function syncUrl() {
            const url = new URL(shareUrl());
            url.hash = location.hash;
            history.replaceState(null, '', url);
        }

        function setSplit(pct) {
            split = Math.max(0, Math.min(100, pct));
            stage.style.setProperty('--split', split + '%');
            const rounded = Math.round(split);
            const handle = document.getElementById('split-handle');
            handle.setAttribute('aria-valuenow', String(rounded));
            handle.setAttribute('aria-valuetext', '왼쪽 원래 색 ' + rounded + '%, 오른쪽 색약자 ' + (100 - rounded) + '%');
            if (liveGl) liveGl.uSplit = split / 100;
        }

        function layoutStage() {
            if (cameraOn) {
                resizeLive();
                return;
            }
            if (!cache) return;
            const wrap = document.getElementById('stage-wrap');
            const maxW = wrap.clientWidth || 320;
            const maxH = Math.min(window.innerHeight * 0.72, 680);
            const ar = cache.w / cache.h;
            let width = maxW;
            let height = width / ar;
            if (height > maxH) {
                height = maxH;
                width = Math.min(maxW, height * ar);
            }
            stage.style.width = Math.round(width) + 'px';
            stage.style.height = Math.round(height) + 'px';
        }

        function runSim() {
            if (!cache) return;
            if (viewSim.width !== cache.w) viewSim.width = cache.w;
            if (viewSim.height !== cache.h) viewSim.height = cache.h;
            stage.setAttribute('aria-busy', 'true');
            if (state.severity <= 0) {
                simCtx.putImageData(cache.original, 0, 0);
            } else {
                const out = renderLinear(cache.lin, cache.w, cache.h, state.type, state.severity, cache.original.data);
                simCtx.putImageData(new ImageData(out, cache.w, cache.h), 0, 0);
            }
            stage.removeAttribute('aria-busy');
        }

        function scheduleSim() {
            if (simFrame) {
                simQueued = true;
                return;
            }
            simFrame = requestAnimationFrame(function () {
                simFrame = 0;
                const again = simQueued;
                simQueued = false;
                runSim();
                if (again) scheduleSim();
            });
        }

        function setSource(sourceCanvas) {
            const w = sourceCanvas.width;
            const h = sourceCanvas.height;
            viewOriginal.width = w;
            viewOriginal.height = h;
            originalCtx.drawImage(sourceCanvas, 0, 0);
            const original = originalCtx.getImageData(0, 0, w, h);
            cache = { w: w, h: h, original: original, lin: buildLinear(original.data) };
            layoutStage();
            runSim();
        }

        function setPageTitle(title) {
            const hero = document.querySelector('h1');
            if (hero) hero.textContent = title;
            document.title = title === HUB_TITLE ? '시각 체험 | 다름색' : title + ' | 시각 체험 | 다름색';
            const heading = document.getElementById('viewer-title');
            if (heading) heading.hidden = true;
        }

        function setCameraChrome(on) {
            document.getElementById('page-hero').classList.toggle('is-round', on);
            const viewer = document.getElementById('viewer');
            if (viewer) viewer.setAttribute('aria-labelledby', on ? 'page-title' : 'viewer-title');
        }

        function showHub() {
            state.camera = false;
            state.scene = null;
            state.userPhoto = false;
            document.getElementById('hub').hidden = false;
            document.getElementById('scenes').hidden = false;
            document.getElementById('viewer').hidden = true;
            document.getElementById('preview').hidden = true;
            document.getElementById('cam-start').hidden = true;
            document.getElementById('viewer-title').hidden = false;
            setCameraChrome(false);
            setPageTitle(HUB_TITLE);
        }

        function showViewer(title, camera) {
            document.getElementById('hub').hidden = true;
            document.getElementById('scenes').hidden = true;
            document.getElementById('viewer').hidden = false;
            const heading = document.getElementById('viewer-title');
            heading.textContent = title;
            heading.hidden = true;
            const viewer = document.getElementById('viewer');
            if (viewer) viewer.setAttribute('aria-labelledby', 'page-title');
            setCameraChrome(!!camera);
            setPageTitle(title);
        }

        function revealPreview() {
            document.getElementById('preview').hidden = false;
            document.getElementById('cam-start').hidden = true;
        }

        function setStillMode() {
            stage.classList.remove('is-live');
            document.getElementById('live-view').hidden = true;
            document.getElementById('view-original').hidden = false;
            document.getElementById('view-sim').hidden = false;
        }

        function setLiveMode() {
            stage.classList.add('is-live');
            document.getElementById('live-view').hidden = false;
            document.getElementById('view-original').hidden = true;
            document.getElementById('view-sim').hidden = true;
            const cap = document.getElementById('scene-caption');
            cap.hidden = true;
            cap.textContent = '';
        }

        function showScene(id, opts) {
            stopCamera(false);
            const scene = sceneById[resolveSceneId(id)] || sceneById.parking;
            state.scene = scene.id;
            state.userPhoto = false;
            state.camera = false;
            showViewer(scene.name);
            document.getElementById('cam-start').hidden = true;
            revealPreview();
            setStillMode();
            setSource(scene.canvas);
            const cap = document.getElementById('scene-caption');
            cap.hidden = false;
            cap.textContent = scene.caption;
            if (!opts || !opts.silent) announce(scene.name + ' 장면을 보여 줍니다.');
            if (!opts || !opts.keepUrl) syncUrl();
        }

        function openCameraScreen(autoStart) {
            state.camera = true;
            state.scene = null;
            state.userPhoto = false;
            showViewer(CAMERA_TITLE, true);
            document.getElementById('preview').hidden = true;
            document.getElementById('cam-start').hidden = autoStart;
            const cap = document.getElementById('scene-caption');
            cap.hidden = true;
            cap.textContent = '';
            if (autoStart) startCamera();
        }

        function buildScenes() {
            SCENES.forEach(function (scene) {
                if (!scene.canvas) {
                    scene.canvas = document.createElement('canvas');
                    scene.canvas.width = SCENE_W;
                    scene.canvas.height = SCENE_H;
                }
                const ctx = scene.canvas.getContext('2d');
                ctx.clearRect(0, 0, SCENE_W, SCENE_H);
                scene.draw(ctx, SCENE_W, SCENE_H);
                const thumb = document.querySelector('canvas[data-thumb="' + scene.id + '"]');
                if (!thumb) return;
                const compact = document.createElement('canvas');
                compact.width = SCENE_W;
                compact.height = SCENE_H;
                drawCompact = true;
                try { scene.draw(compact.getContext('2d'), SCENE_W, SCENE_H); }
                finally { drawCompact = false; }
                const tctx = thumb.getContext('2d');
                tctx.imageSmoothingEnabled = true;
                try { tctx.imageSmoothingQuality = 'high'; } catch (err) {}
                tctx.clearRect(0, 0, thumb.width, thumb.height);
                tctx.drawImage(compact, 0, 0, thumb.width, thumb.height);
            });
        }

        function simulateCanvas(canvas) {
            if (state.severity <= 0) return;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const out = renderLinear(buildLinear(image.data), canvas.width, canvas.height, state.type, state.severity, image.data);
            image.data.set(out);
            ctx.putImageData(image, 0, 0);
        }

        function renderQuiz() {
            const q = QUESTIONS[quiz.index];
            document.getElementById('quiz-prompt').textContent = q.prompt;
            document.getElementById('quiz-progress').textContent = (quiz.index + 1) + ' / ' + QUESTIONS.length;
            quizOptions.replaceChildren();
            quiz.answered = false;
            quizNext.hidden = true;
            q.options.forEach(function (opt, i) {
                const letter = '가나다라'[i];
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice';
                btn.setAttribute('aria-label', '선택 ' + letter);
                const key = document.createElement('span');
                key.className = 'choice-key';
                key.textContent = letter;
                const canvas = document.createElement('canvas');
                canvas.width = 320;
                canvas.height = 168;
                canvas.setAttribute('aria-hidden', 'true');
                const name = document.createElement('span');
                name.className = 'choice-name';
                btn.append(key, canvas, name);
                btn.addEventListener('click', function () { answerQuiz(i); });
                quizOptions.append(btn);
                paintChoice(canvas, q, opt);
                simulateCanvas(canvas);
            });
        }

        function repaintChoices() {
            const q = QUESTIONS[quiz.index];
            const buttons = quizOptions.querySelectorAll('.choice');
            if (!buttons.length) return;
            buttons.forEach(function (btn, i) {
                const canvas = btn.querySelector('canvas');
                paintChoice(canvas, q, q.options[i]);
                simulateCanvas(canvas);
            });
        }

        function quizClosing() {
            const n = quiz.correct;
            let line = '다섯 문제 중 ' + n + '개를 구분했습니다.';
            if (n === QUESTIONS.length) {
                line += ' 이 유형에서는 모두 구분하셨습니다. 다른 유형으로 바꾸면 같은 문제가 어려워질 수 있습니다.';
            } else if (n <= 2) {
                line += ' 구분하기 어려웠다면, 색만으로 된 버튼과 표가 매일 이렇게 모호하다는 뜻입니다. 사람의 문제가 아니라 화면의 문제입니다.';
            } else {
                line += ' 일부는 구분되고 일부는 비슷했습니다. 유형에 따라 어려운 색이 달라집니다.';
            }
            return line;
        }

        function answerQuiz(index) {
            if (quiz.answered) return;
            quiz.answered = true;
            const q = QUESTIONS[quiz.index];
            const picked = q.options[index];
            if (picked.correct) quiz.correct += 1;
            const buttons = quizOptions.querySelectorAll('.choice');
            buttons.forEach(function (btn, i) {
                const opt = q.options[i];
                const letter = '가나다라'[i];
                btn.disabled = true;
                let nameText = opt.label;
                if (opt.correct) nameText += ' · 정답';
                if (i === index && !opt.correct) nameText += ' · 고른 답';
                let nameEl = btn.querySelector('.choice-name');
                if (!nameEl) {
                    nameEl = document.createElement('span');
                    nameEl.className = 'choice-name';
                    btn.append(nameEl);
                }
                nameEl.textContent = nameText;
                if (opt.correct) btn.classList.add('is-correct');
                if (i === index) btn.classList.add('is-picked');
                btn.setAttribute('aria-label', letter + ', ' + opt.label + (opt.correct ? ', 정답' : '') + (i === index ? ', 고른 답' : ''));
            });
            document.getElementById('quiz-score').textContent = '맞힌 문제 ' + quiz.correct + '개';
            const correct = q.options.filter(function (opt) { return opt.correct; })[0];
            let message;
            if (picked.correct) message = '맞았어요. 이 칸은 ' + correct.label + '입니다.';
            else message = '이번엔 ' + picked.label + eul(picked.label) + ' 고르셨어요. 정답은 ' + correct.label + '입니다. 비슷해 보여도 괜찮습니다.';
            if (quiz.index === QUESTIONS.length - 1) {
                quizNext.hidden = true;
                message += ' ' + quizClosing();
            } else {
                quizNext.hidden = false;
            }
            quizFeedback.textContent = message;
        }

        function restartQuiz() {
            quiz.index = 0;
            quiz.correct = 0;
            quiz.answered = false;
            quizFeedback.textContent = '';
            document.getElementById('quiz-score').textContent = '맞힌 문제 0개';
            renderQuiz();
        }

        function readParams() {
            const params = new URLSearchParams(location.search);
            const type = params.get('type');
            if (TYPE_LABEL[type]) state.type = type;
            const requested = params.get('scene');
            const sceneId = resolveSceneId(requested);
            state.scene = sceneById[sceneId] ? sceneId : null;
            state.legacyScene = requested === 'traffic' && state.scene === 'parking';
            state.camera = params.get('camera') === '1' && !state.scene;
        }

        function isImageFile(file) {
            if (file.type && file.type.indexOf('image/') === 0) return true;
            return /\.(png|jpe?g|gif|webp|bmp|avif|heic|heif)$/i.test(file.name || '');
        }

        function loadImageElement(file) {
            return new Promise(function (resolve, reject) {
                const url = URL.createObjectURL(file);
                const img = new Image();
                img.onload = function () {
                    URL.revokeObjectURL(url);
                    resolve(img);
                };
                img.onerror = function () {
                    URL.revokeObjectURL(url);
                    reject(new Error('decode'));
                };
                img.src = url;
            });
        }

        async function fileToCanvas(file) {
            let bitmap;
            try {
                bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
            } catch (err) {
                bitmap = await loadImageElement(file);
            }
            const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
            const w = Math.max(1, Math.round(bitmap.width * scale));
            const h = Math.max(1, Math.round(bitmap.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(bitmap, 0, 0, w, h);
            if (bitmap.close) bitmap.close();
            return { canvas: canvas, scaled: scale < 1 };
        }

        async function loadFile(file) {
            if (!file) return;
            if (!isImageFile(file)) {
                announce('이미지 파일만 열 수 있어요.');
                return;
            }
            if (file.size > 25 * 1024 * 1024) {
                announce('25MB보다 큰 사진은 이 화면에서 다루기 어려워요. 더 작은 사진을 골라 주세요.');
                return;
            }
            try {
                stopCamera(false);
                const result = await fileToCanvas(file);
                state.userPhoto = true;
                state.camera = true;
                showViewer(CAMERA_TITLE, true);
                revealPreview();
                setStillMode();
                setSource(result.canvas);
                const cap = document.getElementById('scene-caption');
                cap.hidden = true;
                cap.textContent = '';
                syncUrl();
            } catch (err) {
                announce('이 형식은 브라우저에서 열리지 않아요. JPG나 PNG로 다시 올려 주세요.');
            }
        }

        function liveSupported() {
            return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        }

        function openCaptureFallback() {
            document.getElementById('file-camera').click();
        }

        function ensureLiveGl() {
            if (liveGl) return liveGl;
            const canvas = document.getElementById('live-view');
            const gl = canvas.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true });
            if (!gl) return null;
            const vs = gl.createShader(gl.VERTEX_SHADER);
            gl.shaderSource(vs, 'attribute vec2 aPos;attribute vec2 aUv;varying vec2 vUv;void main(){vUv=aUv;gl_Position=vec4(aPos,0.0,1.0);}');
            gl.compileShader(vs);
            const fs = gl.createShader(gl.FRAGMENT_SHADER);
            gl.shaderSource(fs, [
                'precision mediump float;',
                'varying vec2 vUv;',
                'uniform sampler2D uTex;',
                'uniform float uSplit;',
                'uniform float uM0;uniform float uM1;uniform float uM2;',
                'uniform float uM3;uniform float uM4;uniform float uM5;',
                'uniform float uM6;uniform float uM7;uniform float uM8;',
                'uniform float uKind;uniform float uSev;',
                'vec3 toLin(vec3 c){bvec3 s=greaterThan(c,vec3(0.04045));vec3 lo=c/12.92;vec3 hi=pow((c+0.055)/1.055,vec3(2.4));return vec3(s.r?hi.r:lo.r,s.g?hi.g:lo.g,s.b?hi.b:lo.b);}',
                'vec3 toSrgb(vec3 c){bvec3 s=greaterThan(c,vec3(0.0031308));vec3 lo=c*12.92;vec3 hi=1.055*pow(max(c,vec3(0.0)),vec3(0.4166667))-0.055;return vec3(s.r?hi.r:lo.r,s.g?hi.g:lo.g,s.b?hi.b:lo.b);}',
                'void main(){vec3 src=texture2D(uTex,vUv).rgb;if(vUv.x<=uSplit){gl_FragColor=vec4(src,1.0);return;}vec3 lin=toLin(src);vec3 outLin;',
                'if(uKind>0.5){float y=dot(lin,vec3(0.2126729,0.7151522,0.0721750));outLin=mix(lin,vec3(y),uSev);}',
                'else{outLin=vec3(dot(vec3(uM0,uM1,uM2),lin),dot(vec3(uM3,uM4,uM5),lin),dot(vec3(uM6,uM7,uM8),lin));}',
                'outLin=clamp(outLin,0.0,1.0);gl_FragColor=vec4(clamp(toSrgb(outLin),0.0,1.0),1.0);}'
            ].join(''));
            gl.compileShader(fs);
            if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return null;
            const prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
                -1, -1, 0, 0,
                1, -1, 1, 0,
                -1, 1, 0, 1,
                1, 1, 1, 1
            ]), gl.STATIC_DRAW);
            const tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            const loc = function (name) { return gl.getUniformLocation(prog, name); };
            liveGl = {
                gl: gl,
                prog: prog,
                buf: buf,
                tex: tex,
                uSplit: 0.5,
                aPos: gl.getAttribLocation(prog, 'aPos'),
                aUv: gl.getAttribLocation(prog, 'aUv'),
                locs: {
                    split: loc('uSplit'), kind: loc('uKind'), sev: loc('uSev'),
                    m: [loc('uM0'), loc('uM1'), loc('uM2'), loc('uM3'), loc('uM4'), loc('uM5'), loc('uM6'), loc('uM7'), loc('uM8')]
                }
            };
            return liveGl;
        }

        function resizeLive() {
            const video = document.getElementById('cam-video');
            const canvas = document.getElementById('live-view');
            const wrap = document.getElementById('stage-wrap');
            const vw = video.videoWidth || 4;
            const vh = video.videoHeight || 3;
            const maxW = wrap.clientWidth || 320;
            const maxH = Math.min(window.innerHeight * 0.62, 640);
            let width = maxW;
            let height = width * (vh / vw);
            if (height > maxH) {
                height = maxH;
                width = Math.min(maxW, height * (vw / vh));
            }
            stage.style.width = Math.round(width) + 'px';
            stage.style.height = Math.round(height) + 'px';
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(2, Math.round(width * dpr));
            canvas.height = Math.max(2, Math.round(height * dpr));
            if (liveGl) liveGl.gl.viewport(0, 0, canvas.width, canvas.height);
        }

        function drawLive() {
            const video = document.getElementById('cam-video');
            const api = ensureLiveGl();
            if (!api || video.readyState < 2) return;
            const gl = api.gl;
            gl.useProgram(api.prog);
            gl.bindBuffer(gl.ARRAY_BUFFER, api.buf);
            gl.enableVertexAttribArray(api.aPos);
            gl.enableVertexAttribArray(api.aUv);
            gl.vertexAttribPointer(api.aPos, 2, gl.FLOAT, false, 16, 0);
            gl.vertexAttribPointer(api.aUv, 2, gl.FLOAT, false, 16, 8);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, api.tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            try {
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
            } catch (err) {
                return;
            }
            const achroma = state.type === 'achroma';
            const m = achroma ? null : matrixFor(state.type, state.severity);
            gl.uniform1f(api.locs.split, split / 100);
            gl.uniform1f(api.locs.kind, achroma ? 1 : 0);
            gl.uniform1f(api.locs.sev, state.severity / 100);
            for (let i = 0; i < 9; i++) gl.uniform1f(api.locs.m[i], m ? m[i] : (i % 4 === 0 ? 1 : 0));
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        function loopLive() {
            if (!cameraOn) return;
            drawLive();
            liveRaf = requestAnimationFrame(loopLive);
        }

        function stopTracks() {
            cameraOn = false;
            if (liveRaf) cancelAnimationFrame(liveRaf);
            liveRaf = 0;
            if (cameraStream) {
                cameraStream.getTracks().forEach(function (track) { track.stop(); });
                cameraStream = null;
            }
            const video = document.getElementById('cam-video');
            if (video) video.srcObject = null;
        }

        function freezeLiveFrame() {
            const video = document.getElementById('cam-video');
            if (!video || video.readyState < 2 || !video.videoWidth) return false;
            const scale = Math.min(1, MAX_EDGE / Math.max(video.videoWidth, video.videoHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
            canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
            state.userPhoto = true;
            state.scene = null;
            setStillMode();
            setSource(canvas);
            return true;
        }

        function stopCamera(freeze) {
            if (freeze) freezeLiveFrame();
            stopTracks();
            if (!freeze) setStillMode();
        }

        async function startCamera() {
            if (liveBlocked || !liveSupported()) {
                openCaptureFallback();
                return;
            }
            try {
                stopTracks();
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
                });
                cameraStream = stream;
                const video = document.getElementById('cam-video');
                video.srcObject = stream;
                video.muted = true;
                video.setAttribute('playsinline', '');
                await video.play();
                if (!ensureLiveGl()) {
                    liveBlocked = true;
                    stopTracks();
                    document.getElementById('cam-start').hidden = false;
                    openCaptureFallback();
                    return;
                }
                cameraOn = true;
                revealPreview();
                setLiveMode();
                resizeLive();
                loopLive();
            } catch (err) {
                liveBlocked = true;
                stopTracks();
                document.getElementById('cam-start').hidden = false;
                openCaptureFallback();
            }
        }

        function bind() {
            document.querySelectorAll('input[name="cvd-type"]').forEach(function (input) {
                input.addEventListener('change', function () {
                    if (!input.checked) return;
                    state.type = input.value;
                    updateNotes();
                    scheduleSim();
                    repaintChoices();
                    syncUrl();
                });
            });
            document.getElementById('cam-open').addEventListener('click', function () {
                const url = new URL(location.href);
                url.searchParams.delete('scene');
                url.searchParams.set('camera', '1');
                history.pushState({ view: 'camera' }, '', url);
                openCameraScreen(true);
            });
            document.getElementById('cam-start').addEventListener('click', startCamera);
            window.addEventListener('popstate', function () {
                stopCamera(false);
                readParams();
                const radio = document.querySelector('input[name="cvd-type"][value="' + state.type + '"]');
                if (radio) radio.checked = true;
                updateNotes();
                if (state.scene) showScene(state.scene, { silent: true, keepUrl: true });
                else if (state.camera) openCameraScreen(false);
                else showHub();
            });
            const cameraInput = document.getElementById('file-camera');
            cameraInput.addEventListener('change', function () {
                const file = cameraInput.files && cameraInput.files[0];
                loadFile(file);
                cameraInput.value = '';
            });
            const handle = document.getElementById('split-handle');
            function moveSplit(e) {
                const rect = stage.getBoundingClientRect();
                if (!rect.width) return;
                const x = Math.min(Math.max(e.clientX, rect.left), rect.right);
                setSplit(((x - rect.left) / rect.width) * 100);
            }
            stage.addEventListener('pointerdown', function (e) {
                if (e.button != null && e.button !== 0) return;
                const onHandle = e.target === handle || handle.contains(e.target);
                if (e.pointerType === 'touch' && !onHandle) return;
                dragging = true;
                pointerId = e.pointerId;
                try { stage.setPointerCapture(pointerId); } catch (err) { /* 합성 이벤트나 일부 브라우저는 포인터 캡처를 거절합니다. */ }
                moveSplit(e);
                if (onHandle) handle.focus();
            });
            window.addEventListener('pointermove', function (e) {
                if (!dragging || e.pointerId !== pointerId) return;
                moveSplit(e);
            });
            function endDrag(e) {
                if (!dragging || e.pointerId !== pointerId) return;
                dragging = false;
                pointerId = null;
            }
            window.addEventListener('pointerup', endDrag);
            window.addEventListener('pointercancel', endDrag);
            handle.addEventListener('keydown', function (e) {
                const step = e.shiftKey ? 1 : 5;
                if (e.key === 'ArrowLeft') setSplit(split - step);
                else if (e.key === 'ArrowRight') setSplit(split + step);
                else if (e.key === 'Home') setSplit(0);
                else if (e.key === 'End') setSplit(100);
                else return;
                e.preventDefault();
            });

            const frame = document.getElementById('stage-frame');
            frame.addEventListener('dragover', function (e) {
                e.preventDefault();
                frame.classList.add('is-drop');
            });
            frame.addEventListener('dragleave', function () { frame.classList.remove('is-drop'); });
            frame.addEventListener('drop', function (e) {
                e.preventDefault();
                frame.classList.remove('is-drop');
                const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
                if (file) loadFile(file);
            });

            quizNext.addEventListener('click', function () {
                if (quiz.index >= QUESTIONS.length - 1) return;
                quiz.index += 1;
                quizFeedback.textContent = '';
                renderQuiz();
            });
            document.getElementById('quiz-restart').addEventListener('click', restartQuiz);
            quizOptions.addEventListener('click', function (e) {
                const btn = e.target.closest('.choice');
                if (!btn) return;
                const index = Array.prototype.indexOf.call(quizOptions.children, btn);
                if (index >= 0) answerQuiz(index);
            });

            document.getElementById('share-btn').addEventListener('click', sharePage);
            document.getElementById('copy-btn').addEventListener('click', copyLink);
            window.addEventListener('resize', function () {
                if (resizeTick) cancelAnimationFrame(resizeTick);
                resizeTick = requestAnimationFrame(layoutStage);
            });
            document.addEventListener('visibilitychange', function () {
                if (document.hidden) stopCamera(true);
            });
            window.addEventListener('pagehide', function () { stopCamera(true); });
            if ('IntersectionObserver' in window) {
                const watcher = new IntersectionObserver(function (entries) {
                    if (cameraOn && entries[0] && entries[0].intersectionRatio < 0.15) stopCamera(true);
                }, { threshold: [0, 0.15, 0.5] });
                watcher.observe(stage);
            }
        }

        function setShareStatus(message) {
            document.getElementById('share-status').textContent = message;
        }

        async function copyLink() {
            const url = shareUrl();
            const field = document.getElementById('share-url');
            field.value = url;
            try {
                await navigator.clipboard.writeText(url);
                field.hidden = true;
                setShareStatus('링크를 복사했어요.');
            } catch (err) {
                field.hidden = false;
                field.focus();
                field.select();
                setShareStatus('자동 복사가 막혀 있어 링크를 보여 드립니다. 길게 눌러 복사해 주세요.');
            }
        }

        async function sharePage() {
            const url = shareUrl();
            const data = {
                title: '다름색 시각 체험',
                text: '색각이상 시선으로 일상을 비교해 보세요. 한국에 약 150만 명이 겪는 차이입니다.',
                url: url
            };
            if (navigator.share) {
                try {
                    await navigator.share(data);
                    setShareStatus('공유 창을 열었습니다.');
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }
            await copyLink();
        }

        function boot(fontsLoadedLater) {
            if (!booted) {
                booted = true;
                try { renderQuiz(); } catch (err) { console.error(err); }
                try { bind(); } catch (err) { console.error(err); }
                try { readParams(); } catch (err) { console.error(err); }
                const radio = document.querySelector('input[name="cvd-type"][value="' + state.type + '"]');
                if (radio) radio.checked = true;
                try { updateNotes(); } catch (err) { console.error(err); }
                try { setSplit(50); } catch (err) { console.error(err); }
                try { buildScenes(); } catch (err) { console.error(err); }
                if (state.scene) {
                    try { showScene(state.scene, { silent: true, keepUrl: true }); } catch (err) { console.error(err); }
                    if (state.legacyScene) syncUrl();
                } else if (state.camera) {
                    try { openCameraScreen(false); } catch (err) { console.error(err); }
                }
                return;
            }
            if (fontsLoadedLater && state.scene && !state.userPhoto && !cameraOn) {
                buildScenes();
                showScene(state.scene, { silent: true, keepUrl: true });
                repaintChoices();
            }
        }

        boot(false);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function () { boot(true); });
        }
    }

    function paintHomeScenes() {
        const root = document.getElementById('home-scene-grid');
        if (!root) return;
        const draw = function () {
            SCENES.forEach(function (scene) {
                const thumb = root.querySelector('canvas[data-thumb="' + scene.id + '"]');
                if (!thumb) return;
                const src = document.createElement('canvas');
                src.width = SCENE_W;
                src.height = SCENE_H;
                drawCompact = true;
                try { scene.draw(src.getContext('2d'), SCENE_W, SCENE_H); }
                finally { drawCompact = false; }
                const ctx = thumb.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                try { ctx.imageSmoothingQuality = 'high'; } catch (err) {}
                ctx.clearRect(0, 0, thumb.width, thumb.height);
                ctx.drawImage(src, 0, 0, thumb.width, thumb.height);
            });
        };
        draw();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    }

    return {
        matrixFor: matrixFor,
        applyLinearPixel: applyLinearPixel,
        linearToSrgb: linearToSrgb,
        initPage: initPage,
        paintHomeScenes: paintHomeScenes
    };
});
