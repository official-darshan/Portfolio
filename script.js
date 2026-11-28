/* ============================================================
   DARSHAN MISTRY — 3D DATA SCIENTIST PORTFOLIO
   Three.js · GSAP ScrollTrigger · Lenis Smooth Scroll
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    /* ===========================================
       1. PRELOADER
    =========================================== */
    const preloader = document.getElementById('preloader');
    const counter = document.getElementById('counter');
    const barFill = document.querySelector('.preloader-bar-fill');
    let count = 0;

    const preloaderInterval = setInterval(() => {
        count += Math.floor(Math.random() * 3) + 1;
        if (count > 100) count = 100;
        counter.textContent = count;
        barFill.style.width = count + '%';

        if (count >= 100) {
            clearInterval(preloaderInterval);
            setTimeout(() => {
                gsap.to(preloader, {
                    yPercent: -100,
                    duration: 0.8,
                    ease: 'power3.inOut',
                    onComplete: () => {
                        preloader.style.display = 'none';
                        animateHeroEntrance();
                    }
                });
            }, 300);
        }
    }, 30);

    /* ===========================================
       2. LENIS SMOOTH SCROLL
    =========================================== */
    let lenis;
    try {
        lenis = new Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smooth: true,
        });

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);

        // Connect GSAP ScrollTrigger to Lenis
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    } catch (e) {
        console.warn('Lenis not loaded, using native scroll');
    }

    /* ===========================================
       3. GSAP + SCROLLTRIGGER SETUP
    =========================================== */
    gsap.registerPlugin(ScrollTrigger);

    /* ===========================================
       4. THREE.JS HERO SCENE
    =========================================== */
    const heroCanvas = document.getElementById('hero-canvas');
    let scene, camera, renderer, dataGroup, particlesGeo;
    let mouseX = 0, mouseY = 0;

    function initThreeJS() {
        scene = new THREE.Scene();

        camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        camera.position.z = 30;

        renderer = new THREE.WebGLRenderer({
            canvas: heroCanvas,
            alpha: true,
            antialias: true
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // === Particle System ===
        const particleCount = 1800;
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);

        for (let i = 0; i < particleCount; i++) {
            const radius = 12 + Math.random() * 14;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i * 3]     = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);

            // Mix between cyan (#00e5ff) and purple (#7c3aed)
            const mix = Math.random();
            colors[i * 3]     = mix * 0.486;              // R
            colors[i * 3 + 1] = mix * 0.227 + (1-mix) * 0.898; // G
            colors[i * 3 + 2] = mix * 0.918 + (1-mix) * 1.0;   // B

            sizes[i] = Math.random() * 0.08 + 0.02;
        }

        particlesGeo = new THREE.BufferGeometry();
        particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particlesMat = new THREE.PointsMaterial({
            size: 0.06,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true,
        });

        const particles = new THREE.Points(particlesGeo, particlesMat);

        // === Connection Lines ===
        const linePositions = [];
        const maxDist = 2.8;
        const maxLines = 400;
        let lineCount = 0;

        for (let i = 0; i < particleCount && lineCount < maxLines; i++) {
            for (let j = i + 1; j < particleCount && lineCount < maxLines; j++) {
                const dx = positions[i*3] - positions[j*3];
                const dy = positions[i*3+1] - positions[j*3+1];
                const dz = positions[i*3+2] - positions[j*3+2];
                const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

                if (dist < maxDist) {
                    linePositions.push(
                        positions[i*3], positions[i*3+1], positions[i*3+2],
                        positions[j*3], positions[j*3+1], positions[j*3+2]
                    );
                    lineCount++;
                }
            }
        }

        const linesGeo = new THREE.BufferGeometry();
        linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));

        const linesMat = new THREE.LineBasicMaterial({
            color: 0x00e5ff,
            transparent: true,
            opacity: 0.08,
            blending: THREE.AdditiveBlending,
        });

        const lines = new THREE.LineSegments(linesGeo, linesMat);

        // Group everything
        dataGroup = new THREE.Group();
        dataGroup.add(particles);
        dataGroup.add(lines);
        scene.add(dataGroup);

        // Mouse tracking
        document.addEventListener('mousemove', (e) => {
            mouseX = (e.clientX / window.innerWidth) * 2 - 1;
            mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        // Resize handler
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Animation loop
        function animate() {
            requestAnimationFrame(animate);

            dataGroup.rotation.y += 0.0008;
            dataGroup.rotation.x += 0.0003;

            // Subtle mouse parallax
            camera.position.x += (mouseX * 3 - camera.position.x) * 0.03;
            camera.position.y += (mouseY * 2 - camera.position.y) * 0.03;
            camera.lookAt(scene.position);

            renderer.render(scene, camera);
        }

        animate();
    }

    // Scroll-based fade for the hero canvas
    function setupHeroScrollFade() {
        gsap.to('#hero-canvas', {
            opacity: 0,
            scrollTrigger: {
                trigger: '#hero',
                start: 'center center',
                end: 'bottom top',
                scrub: true,
            }
        });
    }

    /* ===========================================
       5. CUSTOM CURSOR
    =========================================== */
    const dot = document.querySelector('.cursor-dot');
    const outline = document.querySelector('.cursor-outline');
    let cursorX = 0, cursorY = 0;
    let outlineX = 0, outlineY = 0;

    document.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;
        dot.style.left = cursorX + 'px';
        dot.style.top = cursorY + 'px';
    });

    function animateCursor() {
        outlineX += (cursorX - outlineX) * 0.12;
        outlineY += (cursorY - outlineY) * 0.12;
        outline.style.left = outlineX + 'px';
        outline.style.top = outlineY + 'px';
        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    // Hover effects
    const hoverables = document.querySelectorAll('a, button, [data-tilt], .cert-card, .proj-tags span, .sk-tags span, .social-pill');
    hoverables.forEach(el => {
        el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
        el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });

    // Hide cursor on mobile
    if ('ontouchstart' in window) {
        dot.style.display = 'none';
        outline.style.display = 'none';
        document.body.style.cursor = 'auto';
        document.querySelectorAll('a, button').forEach(el => el.style.cursor = 'auto');
    }

    /* ===========================================
       6. HERO ENTRANCE ANIMATION
    =========================================== */
    function animateHeroEntrance() {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' }});

        tl.fromTo('.hero-tag', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 })
          .fromTo('.hero-status', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, '<0.1')
          .fromTo('.hero-name .reveal-up',
              { opacity: 0, y: '110%' },
              { opacity: 1, y: '0%', duration: 1, stagger: 0.15, ease: 'power4.out' },
              '<0.2'
          )
          .fromTo('.hero-subtitle', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.4')
          .fromTo('.hero-ctas a', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, '-=0.3')
          .fromTo('.hero-scroll', { opacity: 0 }, { opacity: 1, duration: 0.6 }, '-=0.2');
    }

    /* ===========================================
       7. SCROLL-TRIGGERED TEXT REVEALS
    =========================================== */
    function setupScrollAnimations() {
        // Reveal-up elements
        gsap.utils.toArray('.reveal-up').forEach(el => {
            // Skip hero elements (handled by entrance animation)
            if (el.closest('#hero')) return;

            gsap.to(el, {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: el,
                    start: 'top 85%',
                    toggleActions: 'play none none none',
                }
            });
        });

        // Section labels
        gsap.utils.toArray('.section-label').forEach(el => {
            gsap.from(el, {
                opacity: 0,
                y: 20,
                duration: 0.6,
                scrollTrigger: {
                    trigger: el,
                    start: 'top 85%',
                }
            });
        });

        // Project cards stagger
        gsap.utils.toArray('.project-card').forEach((card, i) => {
            gsap.from(card, {
                opacity: 0,
                y: 60,
                duration: 0.8,
                delay: i * 0.1,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: card,
                    start: 'top 85%',
                }
            });
        });

        // Skill cards
        gsap.utils.toArray('.skill-card').forEach((card, i) => {
            gsap.from(card, {
                opacity: 0,
                y: 40,
                duration: 0.6,
                delay: i * 0.08,
                scrollTrigger: {
                    trigger: card,
                    start: 'top 85%',
                }
            });
        });

        // Timeline items
        gsap.utils.toArray('.tl-item').forEach((item, i) => {
            gsap.from(item, {
                opacity: 0,
                x: -30,
                duration: 0.6,
                delay: i * 0.15,
                scrollTrigger: {
                    trigger: item,
                    start: 'top 85%',
                }
            });
        });

        // Cert cards
        gsap.utils.toArray('.cert-card').forEach((card, i) => {
            gsap.from(card, {
                opacity: 0,
                y: 40,
                scale: 0.95,
                duration: 0.6,
                delay: i * 0.1,
                scrollTrigger: {
                    trigger: card,
                    start: 'top 85%',
                }
            });
        });

        // Stats counter
        gsap.utils.toArray('.stat-num').forEach(num => {
            const target = parseInt(num.dataset.target);
            gsap.to(num, {
                innerText: target,
                duration: 1.5,
                ease: 'power2.out',
                snap: { innerText: 1 },
                scrollTrigger: {
                    trigger: num,
                    start: 'top 85%',
                }
            });
        });

        // About image
        gsap.from('.about-img-wrap', {
            opacity: 0,
            scale: 0.9,
            duration: 0.8,
            scrollTrigger: {
                trigger: '.about-img-wrap',
                start: 'top 80%',
            }
        });

        // About code block
        gsap.from('.about-code', {
            opacity: 0,
            y: 30,
            duration: 0.6,
            scrollTrigger: {
                trigger: '.about-code',
                start: 'top 85%',
            }
        });

        // Contact elements
        gsap.from('.contact-sub', { opacity: 0, y: 20, duration: 0.6, scrollTrigger: { trigger: '.contact-sub', start: 'top 85%' }});
        gsap.from('.contact-details', { opacity: 0, y: 20, duration: 0.6, scrollTrigger: { trigger: '.contact-details', start: 'top 85%' }});
        gsap.from('.contact-socials', { opacity: 0, y: 20, duration: 0.6, scrollTrigger: { trigger: '.contact-socials', start: 'top 85%' }});
        gsap.from('.contact-right', { opacity: 0, y: 40, duration: 0.8, scrollTrigger: { trigger: '.contact-right', start: 'top 85%' }});

        // Footer big name letters
        gsap.fromTo('.footer-big-name span',
            { yPercent: 60, opacity: 0.2 },
            {
                yPercent: 0,
                opacity: 1,
                duration: 0.6,
                stagger: 0.04,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: 'footer',
                    start: 'top 98%',
                }
            }
        );

        // Timeline line draw
        gsap.from('.tl-line', {
            scaleY: 0,
            transformOrigin: 'top',
            duration: 1.5,
            ease: 'power2.out',
            scrollTrigger: {
                trigger: '.timeline',
                start: 'top 80%',
            }
        });
    }

    /* ===========================================
       8. FLOATING OBJECTS PARALLAX
    =========================================== */
    function setupParallax() {
        const objects = [
            { el: '.fl-sphere',  yStart: 0, yEnd: -120, rotate: 180 },
            { el: '.fl-cube',    yStart: 0, yEnd: 100,  rotate: -90 },
            { el: '.fl-ring',    yStart: 0, yEnd: -80,  rotate: 360 },
            { el: '.fl-diamond', yStart: 0, yEnd: 60,   rotate: 180 },
        ];

        objects.forEach(obj => {
            const el = document.querySelector(obj.el);
            if (!el) return;

            gsap.to(el, {
                y: obj.yEnd,
                rotation: obj.rotate,
                scrollTrigger: {
                    trigger: '#skills',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 1.5,
                }
            });
        });
    }

    /* ===========================================
       9. NAVBAR SCROLL BEHAVIOR
    =========================================== */
    function setupNavbar() {
        const navbar = document.getElementById('navbar');
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('[data-nav]');

        // Scroll state
        ScrollTrigger.create({
            start: 100,
            onUpdate: (self) => {
                if (self.scroll() > 100) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            }
        });

        // Active section highlighting
        sections.forEach(section => {
            ScrollTrigger.create({
                trigger: section,
                start: 'top center',
                end: 'bottom center',
                onEnter: () => setActiveNav(section.id),
                onEnterBack: () => setActiveNav(section.id),
            });
        });

        function setActiveNav(id) {
            navLinks.forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === '#' + id);
            });
        }
    }

    /* ===========================================
       10. MOBILE MENU
    =========================================== */
    function setupMobileMenu() {
        const hamburger = document.getElementById('hamburger');
        const mobileMenu = document.getElementById('mobile-menu');
        const mobileLinks = mobileMenu.querySelectorAll('a');

        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            mobileMenu.classList.toggle('open');
            document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
        });

        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                mobileMenu.classList.remove('open');
                document.body.style.overflow = '';
            });
        });
    }

    /* ===========================================
       11. 3D TILT EFFECT
    =========================================== */
    function setupTilt() {
        const tiltCards = document.querySelectorAll('[data-tilt]');

        tiltCards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateX = (y - centerY) / centerY * -5;
                const rotateY = (x - centerX) / centerX * 5;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`;

                // Update CSS variables for glow effect
                card.style.setProperty('--mouse-x', x + 'px');
                card.style.setProperty('--mouse-y', y + 'px');
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
            });
        });
    }

    /* ===========================================
       12. LIGHTBOX
    =========================================== */
    function setupLightbox() {
        const lightbox = document.getElementById('lightbox');
        const lbImg = lightbox.querySelector('.lb-img');
        const lbClose = lightbox.querySelector('.lb-close');

        document.querySelectorAll('.cert-card').forEach(card => {
            const img = card.querySelector('.cert-image img');
            if (!img) return;
            card.addEventListener('click', (e) => {
                e.stopPropagation();
                lbImg.src = img.src;
                lbImg.alt = img.alt;
                lightbox.classList.add('active');
            });
        });

        lbClose.addEventListener('click', (e) => {
            e.stopPropagation();
            lightbox.classList.remove('active');
        });

        lightbox.addEventListener('click', () => {
            lightbox.classList.remove('active');
        });

        lbImg.addEventListener('click', (e) => e.stopPropagation());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') lightbox.classList.remove('active');
        });
    }

    /* ===========================================
       13. CONTACT FORM (FormSubmit AJAX + Topic Chips)
    =========================================== */
    function setupContactForm() {
        const form = document.getElementById('contact-form');
        const status = document.getElementById('form-status');
        const msgInput = document.getElementById('message');
        const submitBtn = form ? form.querySelector('.submit-btn') : null;
        if (!form) return;

        document.querySelectorAll('.topic-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.topic-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                if (msgInput && !msgInput.value.trim()) {
                    msgInput.value = `Hi Darshan, I'd like to connect regarding a ${chip.dataset.topic}. `;
                    msgInput.focus();
                }
            });
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const activeChip = document.querySelector('.topic-chip.active');
            const topic = activeChip ? activeChip.dataset.topic : 'Portfolio Inquiry';
            const name = document.getElementById('user_name').value.trim();
            const email = document.getElementById('user_email').value.trim();
            const org = document.getElementById('user_org').value.trim() || 'Not specified';
            const message = msgInput.value.trim();

            if (!name || !email || !message) return;

            if (submitBtn) submitBtn.disabled = true;
            status.textContent = 'Sending message...';
            status.style.color = 'var(--accent)';

            try {
                const res = await fetch('https://formsubmit.co/ajax/official.darshan06@gmail.com', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        organization: org,
                        topic,
                        message,
                        _subject: `[Portfolio] ${topic} from ${name}`,
                        _template: 'table'
                    })
                });

                const data = await res.json();
                if (res.ok && (data.success === 'true' || data.success === true)) {
                    status.textContent = '✓ Message sent! Thank you for reaching out.';
                    status.style.color = '#22c55e';
                    form.reset();
                } else {
                    throw new Error(data.message || 'Submission failed');
                }
            } catch (err) {
                status.textContent = '✗ Could not send automatically. Please email official.darshan06@gmail.com directly.';
                status.style.color = '#ef4444';
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    /* ===========================================
       14. SMOOTH SCROLL FOR ANCHOR LINKS
    =========================================== */
    function setupSmoothAnchors() {
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const target = document.querySelector(link.getAttribute('href'));
                if (!target) return;
                e.preventDefault();

                if (lenis) {
                    lenis.scrollTo(target, { offset: -80 });
                } else {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }

    /* ===========================================
       14B. ABOUT DATA-WAVE BACKGROUND ANIMATION
    =========================================== */
    function initAboutDataCanvas() {
        const canvas = document.getElementById('about-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const aboutSection = document.getElementById('about');
        let w = 0, h = 0, t = 0;

        const nodes = Array.from({ length: 28 }, () => ({
            x: Math.random(),
            y: Math.random(),
            vx: (Math.random() - 0.5) * 0.0005,
            vy: (Math.random() - 0.5) * 0.0005,
            r: Math.random() * 2 + 1.2,
            val: (Math.random() * 0.99).toFixed(2)
        }));

        function resize() {
            w = canvas.width = aboutSection.offsetWidth;
            h = canvas.height = aboutSection.offsetHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        function draw() {
            ctx.clearRect(0, 0, w, h);
            t += 0.015;

            // Perspective data grid dots
            const step = 48;
            ctx.fillStyle = 'rgba(0, 229, 255, 0.09)';
            for (let gx = 0; gx < w; gx += step) {
                for (let gy = 0; gy < h; gy += step) {
                    const pulse = Math.sin(gx * 0.01 + t) * Math.cos(gy * 0.01 - t);
                    if (pulse > 0.35) {
                        ctx.beginPath();
                        ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            // Layered flowing data-wave curves
            const waves = [
                { amp: 48, freq: 0.0035, speed: 1.0, yOff: 0.35, color: 'rgba(0, 229, 255, 0.14)' },
                { amp: 65, freq: 0.0025, speed: -0.7, yOff: 0.52, color: 'rgba(124, 58, 237, 0.14)' },
                { amp: 35, freq: 0.0045, speed: 1.4, yOff: 0.70, color: 'rgba(0, 229, 255, 0.09)' }
            ];

            waves.forEach(wv => {
                ctx.beginPath();
                ctx.strokeStyle = wv.color;
                ctx.lineWidth = 1.5;
                for (let x = 0; x <= w; x += 10) {
                    const y = h * wv.yOff + Math.sin(x * wv.freq + t * wv.speed) * wv.amp + Math.cos(x * wv.freq * 0.5 - t) * 18;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            });

            // Floating telemetry nodes + connections
            ctx.font = '10px "JetBrains Mono", monospace';
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                n.x = (n.x + n.vx + 1) % 1;
                n.y = (n.y + n.vy + 1) % 1;
                const px = n.x * w;
                const py = n.y * h;

                for (let j = i + 1; j < nodes.length; j++) {
                    const m = nodes[j];
                    const mx = m.x * w;
                    const my = m.y * h;
                    const dist = Math.hypot(px - mx, py - my);
                    if (dist < 170) {
                        ctx.strokeStyle = `rgba(0, 229, 255, ${(1 - dist / 170) * 0.14})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(px, py);
                        ctx.lineTo(mx, my);
                        ctx.stroke();
                    }
                }

                ctx.fillStyle = 'rgba(0, 229, 255, 0.45)';
                ctx.beginPath();
                ctx.arc(px, py, n.r, 0, Math.PI * 2);
                ctx.fill();

                if (i % 4 === 0) {
                    ctx.fillStyle = 'rgba(124, 58, 237, 0.45)';
                    ctx.fillText(`σ=${n.val}`, px + 8, py - 4);
                }
            }

            requestAnimationFrame(draw);
        }

        draw();
    }

    /* ===========================================
       14C. ANIMATED CODE BLOCK (TYPING + RUN)
    =========================================== */
    function initCodeAnimation() {
        const codeEl = document.getElementById('typed-code');
        const runBtn = document.getElementById('run-code-btn');
        const outputEl = document.getElementById('code-output');
        if (!codeEl) return;

        const tokens = [
            { text: 'import', cls: 'kw' }, { text: ' pandas ', cls: '' }, { text: 'as', cls: 'kw' }, { text: ' pd\n', cls: '' },
            { text: 'from', cls: 'kw' }, { text: ' xgboost ', cls: '' }, { text: 'import', cls: 'kw' }, { text: ' XGBRegressor\n\n', cls: '' },
            { text: 'def', cls: 'kw' }, { text: ' decode_insights', cls: 'fn' }, { text: '(raw_df):\n', cls: '' },
            { text: '    clean = raw_df.dropna().pipe(engineer_features)\n', cls: '' },
            { text: '    ', cls: '' }, { text: 'return', cls: 'kw' }, { text: ' forecast_and_report(clean)', cls: '' }
        ];

        let started = false;
        function startTyping() {
            if (started) return;
            started = true;
            codeEl.textContent = '';
            let tIdx = 0, cIdx = 0, currentSpan = null;

            function step() {
                if (tIdx >= tokens.length) return;
                const tok = tokens[tIdx];
                if (cIdx === 0) {
                    if (tok.cls) {
                        currentSpan = document.createElement('span');
                        currentSpan.className = tok.cls;
                        codeEl.appendChild(currentSpan);
                    } else {
                        currentSpan = null;
                    }
                }
                const ch = tok.text[cIdx];
                if (currentSpan) currentSpan.textContent += ch;
                else codeEl.appendChild(document.createTextNode(ch));

                cIdx++;
                if (cIdx >= tok.text.length) { tIdx++; cIdx = 0; }
                setTimeout(step, 18);
            }
            step();
        }

        ScrollTrigger.create({
            trigger: '.about-code',
            start: 'top 85%',
            onEnter: startTyping,
            once: true
        });

        if (runBtn && outputEl) {
            runBtn.addEventListener('click', () => {
                startTyping();
                outputEl.classList.add('show');
                outputEl.textContent = '> Running pipeline on 844,338 records...';
                setTimeout(() => {
                    outputEl.textContent = '> ✓ Cleaned 844,338 rows · XGBoost R² = 0.94 · Insights ready';
                }, 650);
            });
        }
    }

    /* ===========================================
       14D. JOURNEY ANNOTATIONS ON SCROLL
    =========================================== */
    function initJourneyAnnotations() {
        document.querySelectorAll('.tl-item').forEach((item, idx) => {
            ScrollTrigger.create({
                trigger: item,
                start: 'top 80%',
                onEnter: () => setTimeout(() => item.classList.add('annotated'), idx * 80),
                once: true
            });
        });
    }

    /* ===========================================
       14E. SKILLS ANIMATED 3D WIREFRAME CANVAS
    =========================================== */
    function initSkillsCanvas() {
        const canvas = document.getElementById('skills-canvas');
        const section = document.getElementById('skills');
        if (!canvas || !section) return;
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, angle = 0;

        // 3D Octahedron vertices & edges
        const verts = [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
        const edges = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];

        const shapes = [
            { x: 0.12, y: 0.22, size: 75, speed: 0.009, color: 'rgba(0, 229, 255, 0.22)' },
            { x: 0.88, y: 0.30, size: 95, speed: -0.007, color: 'rgba(124, 58, 237, 0.24)' },
            { x: 0.82, y: 0.78, size: 70, speed: 0.011, color: 'rgba(0, 229, 255, 0.18)' },
            { x: 0.15, y: 0.82, size: 60, speed: -0.01, color: 'rgba(124, 58, 237, 0.2)' }
        ];

        const sparks = Array.from({ length: 40 }, () => ({
            x: Math.random(), y: Math.random(),
            vy: -(Math.random() * 0.0008 + 0.0003),
            r: Math.random() * 1.6 + 0.6
        }));

        function resize() {
            w = canvas.width = section.offsetWidth;
            h = canvas.height = section.offsetHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        function project(v, a, size, cx, cy) {
            const cosA = Math.cos(a), sinA = Math.sin(a);
            const x1 = v[0] * cosA - v[2] * sinA;
            const z1 = v[0] * sinA + v[2] * cosA;
            const y2 = v[1] * Math.cos(a * 0.6) - z1 * Math.sin(a * 0.6);
            const z2 = v[1] * Math.sin(a * 0.6) + z1 * Math.cos(a * 0.6);
            const scale = 3 / (3.8 + z2);
            return [cx + x1 * size * scale, cy + y2 * size * scale];
        }

        function draw() {
            ctx.clearRect(0, 0, w, h);
            angle += 0.01;

            // Rising data sparks
            sparks.forEach(s => {
                s.y += s.vy;
                if (s.y < 0) s.y = 1;
                ctx.fillStyle = 'rgba(0, 229, 255, 0.28)';
                ctx.beginPath();
                ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // 3D Wireframe polyhedra
            shapes.forEach((sh, idx) => {
                const a = angle * (idx % 2 === 0 ? 1 : -0.8) + idx;
                const cx = sh.x * w;
                const cy = sh.y * h + Math.sin(angle + idx) * 18;
                const pts = verts.map(v => project(v, a, sh.size, cx, cy));
                ctx.strokeStyle = sh.color;
                ctx.lineWidth = 1.2;
                edges.forEach(([i, j]) => {
                    ctx.beginPath();
                    ctx.moveTo(pts[i][0], pts[i][1]);
                    ctx.lineTo(pts[j][0], pts[j][1]);
                    ctx.stroke();
                });
            });

            requestAnimationFrame(draw);
        }
        draw();
    }

    /* ===========================================
       14F. CERTIFICATIONS ACHIEVEMENT BURST CANVAS
    =========================================== */
    function initCertAchievementsCanvas() {
        const canvas = document.getElementById('cert-canvas');
        const section = document.getElementById('certifications');
        if (!canvas || !section) return;
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, t = 0;
        const bursts = [];

        const ambient = Array.from({ length: 32 }, () => ({
            x: Math.random(), y: Math.random(),
            vx: (Math.random() - 0.5) * 0.0004,
            vy: -(Math.random() * 0.0006 + 0.0002),
            size: Math.random() * 2 + 1,
            gold: Math.random() > 0.5
        }));

        function resize() {
            w = canvas.width = section.offsetWidth;
            h = canvas.height = section.offsetHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        function spawnBurst(cx, cy, count = 24) {
            for (let i = 0; i < count; i++) {
                const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
                const spd = Math.random() * 4 + 1.5;
                bursts.push({
                    x: cx, y: cy,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    life: 1,
                    color: i % 3 === 0 ? '250, 204, 21' : (i % 2 === 0 ? '0, 229, 255' : '167, 139, 250')
                });
            }
        }

        section.querySelectorAll('.cert-card').forEach(card => {
            card.addEventListener('mouseenter', (e) => {
                const rect = section.getBoundingClientRect();
                const cr = card.getBoundingClientRect();
                spawnBurst(cr.left - rect.left + cr.width / 2, cr.top - rect.top + cr.height / 2, 18);
            });
            card.addEventListener('click', (e) => {
                const rect = section.getBoundingClientRect();
                spawnBurst(e.clientX - rect.left, e.clientY - rect.top, 32);
            });
        });

        function draw() {
            ctx.clearRect(0, 0, w, h);
            t += 0.01;

            // Orbiting achievement rings
            ctx.strokeStyle = 'rgba(0, 229, 255, 0.07)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(w * 0.5, h * 0.55, w * 0.38, h * 0.28, Math.sin(t * 0.3) * 0.15, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(250, 204, 21, 0.06)';
            ctx.beginPath();
            ctx.ellipse(w * 0.5, h * 0.55, w * 0.28, h * 0.36, -Math.cos(t * 0.25) * 0.2, 0, Math.PI * 2);
            ctx.stroke();

            // Ambient floating achievement sparkles
            ambient.forEach(p => {
                p.x = (p.x + p.vx + 1) % 1;
                p.y = (p.y + p.vy + 1) % 1;
                ctx.fillStyle = p.gold ? 'rgba(250, 204, 21, 0.35)' : 'rgba(0, 229, 255, 0.35)';
                ctx.beginPath();
                ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
                ctx.fill();
            });

            // Interactive particle bursts
            for (let i = bursts.length - 1; i >= 0; i--) {
                const b = bursts[i];
                b.x += b.vx;
                b.y += b.vy;
                b.vx *= 0.96;
                b.vy *= 0.96;
                b.life -= 0.022;
                if (b.life <= 0) { bursts.splice(i, 1); continue; }
                ctx.fillStyle = `rgba(${b.color}, ${b.life})`;
                ctx.beginPath();
                ctx.arc(b.x, b.y, 2.5 * b.life + 0.5, 0, Math.PI * 2);
                ctx.fill();
            }

            requestAnimationFrame(draw);
        }
        draw();
    }

    /* ===========================================
       15. INITIALIZE EVERYTHING
    =========================================== */
    initThreeJS();
    initAboutDataCanvas();
    initCodeAnimation();
    initJourneyAnnotations();
    initSkillsCanvas();
    initCertAchievementsCanvas();
    setupHeroScrollFade();
    setupScrollAnimations();
    setupParallax();
    setupNavbar();
    setupMobileMenu();
    setupTilt();
    setupLightbox();
    setupContactForm();
    setupSmoothAnchors();

});
