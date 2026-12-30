// Crystal Portfolio - Interactive Effects

document.addEventListener('DOMContentLoaded', () => {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const animateOnScroll = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                
                // Animate skill bars when skills section is visible
                if (entry.target.classList.contains('skills')) {
                    const skillBars = entry.target.querySelectorAll('.skill-progress');
                    skillBars.forEach((bar, index) => {
                        setTimeout(() => {
                            bar.style.width = bar.style.getPropertyValue('--progress');
                        }, index * 150);
                    });
                }
            }
        });
    }, observerOptions);

    // Observe all sections except the hero, which has its own entrance animation
    const sections = document.querySelectorAll('section:not(.hero)');
    sections.forEach(section => {
        section.classList.add('animate-section');
        animateOnScroll.observe(section);
    });

    // Parallax effect for background crystals
    document.addEventListener('mousemove', (e) => {
        const crystals = document.querySelectorAll('.crystal');
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;

        crystals.forEach((crystal, index) => {
            const speed = (index + 1) * 0.02;
            const x = (mouseX - 0.5) * speed * 100;
            const y = (mouseY - 0.5) * speed * 100;
            crystal.style.transform = `translate(${x}px, ${y}px)`;
        });
    });

    // Smooth scroll for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Mobile menu
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    if (navToggle && navMenu) {
        const setMenu = (open) => {
            navMenu.classList.toggle('open', open);
            navToggle.setAttribute('aria-expanded', String(open));
        };
        navToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
        navMenu.addEventListener('click', (e) => {
            if (e.target.closest('a')) setMenu(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navMenu.classList.contains('open')) {
                setMenu(false);
                navToggle.focus();
            }
        });
    }

    // Live app cards lean towards the mouse
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.querySelectorAll('.projects-grid--live .project-card').forEach(card => {
            card.addEventListener('pointermove', (e) => {
                const box = card.getBoundingClientRect();
                const x = (e.clientX - box.left) / box.width;
                const y = (e.clientY - box.top) / box.height;
                card.style.setProperty('--tilt-y', `${(x - 0.5) * 7}deg`);
                card.style.setProperty('--tilt-x', `${(0.5 - y) * 7}deg`);
                card.style.setProperty('--light-x', `${x * 100}%`);
                card.style.setProperty('--light-y', `${y * 100}%`);
            });
            card.addEventListener('pointerleave', () => {
                card.style.removeProperty('--tilt-x');
                card.style.removeProperty('--tilt-y');
            });
        });
    }

    // Copy email button
    const copyButton = document.getElementById('copy-email');
    const copyText = document.getElementById('copy-email-text');
    if (copyButton && copyText) {
        let resetTimer;
        copyButton.addEventListener('click', async () => {
            let message = 'COPIED';
            try {
                await navigator.clipboard.writeText(copyButton.dataset.email);
            } catch (error) {
                message = 'COPY FAILED';
            }
            copyText.textContent = message;
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => { copyText.textContent = 'COPY EMAIL'; }, 2500);
        });
    }

    // Keep the copyright year current
    const footerYear = document.getElementById('footer-year');
    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
    }

    // Navigation background on scroll
    const nav = document.querySelector('.nav');
    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > 100) {
            nav.style.background = 'rgba(3, 7, 18, 0.95)';
        } else {
            nav.style.background = 'linear-gradient(180deg, rgba(3, 7, 18, 0.9) 0%, transparent 100%)';
        }

        lastScroll = currentScroll;
    });

    // Add glitch effect to name on hover
    const heroName = document.querySelector('.hero-name');
    if (heroName) {
        heroName.addEventListener('mouseenter', () => {
            heroName.classList.add('glitch');
            setTimeout(() => heroName.classList.remove('glitch'), 500);
        });
    }

    // Typing effect for hero title (optional enhancement)
    const addTypingCursor = () => {
        const title = document.querySelector('.hero-title h2');
        if (title) {
            title.innerHTML += '<span class="cursor">|</span>';
        }
    };

    // Initialize skill bars at 0 width
    const skillBars = document.querySelectorAll('.skill-progress');
    skillBars.forEach(bar => {
        const targetWidth = bar.style.getPropertyValue('--progress');
        bar.style.setProperty('--target-progress', targetWidth);
        bar.style.width = '0';
    });
});

// Add CSS for animations via JavaScript
const style = document.createElement('style');
style.textContent = `
    .animate-section {
        opacity: 0;
        transform: translateY(30px);
        transition: opacity 0.8s ease, transform 0.8s ease;
    }
    
    .animate-section.visible {
        opacity: 1;
        transform: translateY(0);
    }
    
    .skill-progress {
        transition: width 1s ease-out;
    }
    
    .glitch {
        animation: glitch 0.5s ease;
    }
    
    @keyframes glitch {
        0%, 100% { transform: translate(0); }
        20% { transform: translate(-2px, 2px); }
        40% { transform: translate(-2px, -2px); }
        60% { transform: translate(2px, 2px); }
        80% { transform: translate(2px, -2px); }
    }
    
    .cursor {
        animation: blink 1s infinite;
        color: var(--crystal-primary);
    }
    
    @keyframes blink {
        0%, 50% { opacity: 1; }
        51%, 100% { opacity: 0; }
    }
`;
document.head.appendChild(style);
