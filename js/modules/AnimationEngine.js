// AnimationEngine Module - Smooth Animations and Transitions
export class AnimationEngine {
    constructor() {
        this.animations = new Map();
        this.runningAnimations = new Set();
        this.reducedMotion = this.checkReducedMotion();
        this.setupAnimationLibrary();
    }

    checkReducedMotion() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    setupAnimationLibrary() {
        // Define reusable animations
        this.animations.set('fadeIn', {
            keyframes: [
                { opacity: 0 },
                { opacity: 1 }
            ],
            options: {
                duration: 300,
                easing: 'ease-out',
                fill: 'forwards'
            }
        });

        this.animations.set('fadeOut', {
            keyframes: [
                { opacity: 1 },
                { opacity: 0 }
            ],
            options: {
                duration: 300,
                easing: 'ease-out',
                fill: 'forwards'
            }
        });

        this.animations.set('slideIn', {
            keyframes: [
                { transform: 'translateY(20px)', opacity: 0 },
                { transform: 'translateY(0)', opacity: 1 }
            ],
            options: {
                duration: 400,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'forwards'
            }
        });

        this.animations.set('slideOut', {
            keyframes: [
                { transform: 'translateY(0)', opacity: 1 },
                { transform: 'translateY(-20px)', opacity: 0 }
            ],
            options: {
                duration: 400,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'forwards'
            }
        });

        this.animations.set('scaleIn', {
            keyframes: [
                { transform: 'scale(0.8)', opacity: 0 },
                { transform: 'scale(1)', opacity: 1 }
            ],
            options: {
                duration: 300,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'forwards'
            }
        });

        this.animations.set('pulse', {
            keyframes: [
                { transform: 'scale(1)' },
                { transform: 'scale(1.05)' },
                { transform: 'scale(1)' }
            ],
            options: {
                duration: 600,
                easing: 'ease-in-out',
                iterations: 1
            }
        });

        this.animations.set('shake', {
            keyframes: [
                { transform: 'translateX(0)' },
                { transform: 'translateX(-10px)' },
                { transform: 'translateX(10px)' },
                { transform: 'translateX(-10px)' },
                { transform: 'translateX(10px)' },
                { transform: 'translateX(0)' }
            ],
            options: {
                duration: 600,
                easing: 'ease-in-out',
                iterations: 1
            }
        });

        this.animations.set('rotate', {
            keyframes: [
                { transform: 'rotate(0deg)' },
                { transform: 'rotate(360deg)' }
            ],
            options: {
                duration: 1000,
                easing: 'linear',
                iterations: 1
            }
        });
    }

    // Core animation methods
    animate(element, animationName, customOptions = {}) {
        if (!element || this.reducedMotion) {
            return Promise.resolve();
        }

        const animation = this.animations.get(animationName);
        if (!animation) {
            console.warn(`Animation '${animationName}' not found`);
            return Promise.resolve();
        }

        const options = { ...animation.options, ...customOptions };
        
        return new Promise((resolve) => {
            const anim = element.animate(animation.keyframes, options);
            this.runningAnimations.add(anim);
            
            anim.onfinish = () => {
                this.runningAnimations.delete(anim);
                resolve();
            };
            
            anim.oncancel = () => {
                this.runningAnimations.delete(anim);
                resolve();
            };
        });
    }

    animateMultiple(elements, animationName, options = {}) {
        const promises = Array.from(elements).map((element, index) => {
            const delay = options.stagger ? index * (options.stagger || 50) : 0;
            return this.animate(element, animationName, { ...options, delay });
        });
        
        return Promise.all(promises);
    }

    // Specific animation methods
    animateIn(element, type = 'fadeIn') {
        element.style.opacity = '0';
        return this.animate(element, type);
    }

    animateOut(element, type = 'fadeOut') {
        return this.animate(element, type).then(() => {
            element.style.display = 'none';
        });
    }

    animateModalIn(modal) {
        if (this.reducedMotion) {
            modal.style.opacity = '1';
            return Promise.resolve();
        }

        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.9)';
        
        return this.animate(modal, 'scaleIn');
    }

    animateModalOut(modal) {
        return this.animate(modal, 'scaleOut', {
            keyframes: [
                { transform: 'scale(1)', opacity: 1 },
                { transform: 'scale(0.9)', opacity: 0 }
            ],
            duration: 200
        });
    }

    animateNotification(notification) {
        notification.style.transform = 'translateX(100%)';
        
        return this.animate(notification, 'slideInLeft', {
            keyframes: [
                { transform: 'translateX(100%)', opacity: 0 },
                { transform: 'translateX(0)', opacity: 1 }
            ],
            duration: 300
        });
    }

    animateCard(card, index = 0) {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        return this.animate(card, 'slideIn', {
            delay: index * 50
        });
    }

    animateChart(chartElement) {
        return this.animate(chartElement, 'fadeIn', {
            duration: 800
        });
    }

    animateInsights(container) {
        const items = container.querySelectorAll('.insight-item, .prediction-item, .recommendation-item');
        return this.animateMultiple(items, 'slideIn', {
            stagger: 100
        });
    }

    // Page transition animations
    initializePageAnimations() {
        // Animate elements on page load
        const animateOnLoad = document.querySelectorAll('[data-animate]');
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const animationType = entry.target.dataset.animate || 'fadeIn';
                    this.animate(entry.target, animationType);
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1
        });

        animateOnLoad.forEach(element => {
            element.style.opacity = '0';
            observer.observe(element);
        });
    }

    animateThemeTransition() {
        if (this.reducedMotion) return;

        // Create a transition overlay
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: var(--background-color);
            z-index: 9999;
            pointer-events: none;
        `;
        document.body.appendChild(overlay);

        // Animate the overlay
        this.animate(overlay, 'fadeOut', {
            duration: 600
        }).then(() => {
            overlay.remove();
        });
    }

    // Loading animations
    createLoadingSpinner(container) {
        const spinner = document.createElement('div');
        spinner.className = 'loading-spinner';
        spinner.innerHTML = `
            <svg width="50" height="50" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="80 20" />
            </svg>
        `;
        
        container.appendChild(spinner);
        
        this.animate(spinner.querySelector('svg'), 'rotate', {
            iterations: Infinity
        });
        
        return spinner;
    }

    // Progress animations
    animateProgress(progressBar, fromValue, toValue, duration = 1000) {
        if (this.reducedMotion) {
            progressBar.style.width = `${toValue}%`;
            return Promise.resolve();
        }

        const startTime = performance.now();
        
        return new Promise((resolve) => {
            const updateProgress = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                const currentValue = fromValue + (toValue - fromValue) * this.easeOutCubic(progress);
                progressBar.style.width = `${currentValue}%`;
                
                if (progress < 1) {
                    requestAnimationFrame(updateProgress);
                } else {
                    resolve();
                }
            };
            
            requestAnimationFrame(updateProgress);
        });
    }

    // Number counter animation
    animateNumber(element, fromValue, toValue, duration = 1000, format = (n) => Math.round(n)) {
        if (this.reducedMotion) {
            element.textContent = format(toValue);
            return Promise.resolve();
        }

        const startTime = performance.now();
        
        return new Promise((resolve) => {
            const updateNumber = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                const currentValue = fromValue + (toValue - fromValue) * this.easeOutCubic(progress);
                element.textContent = format(currentValue);
                
                if (progress < 1) {
                    requestAnimationFrame(updateNumber);
                } else {
                    element.textContent = format(toValue);
                    resolve();
                }
            };
            
            requestAnimationFrame(updateNumber);
        });
    }

    // Scroll animations
    smoothScrollTo(target, duration = 600) {
        const targetElement = typeof target === 'string' ? document.querySelector(target) : target;
        if (!targetElement) return Promise.resolve();

        const startPosition = window.pageYOffset;
        const targetPosition = targetElement.getBoundingClientRect().top + startPosition;
        const distance = targetPosition - startPosition;
        const startTime = performance.now();

        return new Promise((resolve) => {
            const scrollAnimation = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                const currentPosition = startPosition + distance * this.easeInOutCubic(progress);
                window.scrollTo(0, currentPosition);
                
                if (progress < 1) {
                    requestAnimationFrame(scrollAnimation);
                } else {
                    resolve();
                }
            };
            
            requestAnimationFrame(scrollAnimation);
        });
    }

    // Utility methods
    cancelAllAnimations() {
        this.runningAnimations.forEach(animation => {
            animation.cancel();
        });
        this.runningAnimations.clear();
    }

    // Easing functions
    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    easeOutElastic(t) {
        const c4 = (2 * Math.PI) / 3;
        return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    }

    // Special effects
    createRipple(event, container) {
        if (this.reducedMotion) return;

        const ripple = document.createElement('div');
        ripple.className = 'ripple-effect';
        
        const rect = container.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.5);
            pointer-events: none;
            transform: scale(0);
        `;
        
        container.style.position = 'relative';
        container.style.overflow = 'hidden';
        container.appendChild(ripple);
        
        this.animate(ripple, 'rippleExpand', {
            keyframes: [
                { transform: 'scale(0)', opacity: 1 },
                { transform: 'scale(4)', opacity: 0 }
            ],
            duration: 600
        }).then(() => {
            ripple.remove();
        });
    }

    // Confetti animation for success states
    createConfetti(container) {
        if (this.reducedMotion) return;

        const colors = ['#4CAF50', '#2196F3', '#9C27B0', '#FF9800', '#E91E63'];
        const confettiCount = 50;
        
        for (let i = 0; i < confettiCount; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.cssText = `
                position: absolute;
                width: 10px;
                height: 10px;
                background: ${colors[Math.floor(Math.random() * colors.length)]};
                left: ${Math.random() * 100}%;
                top: -10px;
                opacity: 1;
                transform: rotate(${Math.random() * 360}deg);
                pointer-events: none;
            `;
            
            container.appendChild(confetti);
            
            this.animate(confetti, 'confettiFall', {
                keyframes: [
                    { 
                        transform: `translateY(0) rotate(0deg)`,
                        opacity: 1 
                    },
                    { 
                        transform: `translateY(${window.innerHeight}px) rotate(${Math.random() * 720}deg)`,
                        opacity: 0
                    }
                ],
                duration: 2000 + Math.random() * 1000,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                delay: Math.random() * 200
            }).then(() => {
                confetti.remove();
            });
        }
    }

    // Glow effect for highlights
    addGlowEffect(element) {
        if (this.reducedMotion) return;

        element.style.boxShadow = '0 0 0 rgba(33, 150, 243, 0)';
        
        return this.animate(element, 'glow', {
            keyframes: [
                { boxShadow: '0 0 0 rgba(33, 150, 243, 0)' },
                { boxShadow: '0 0 20px rgba(33, 150, 243, 0.5)' },
                { boxShadow: '0 0 0 rgba(33, 150, 243, 0)' }
            ],
            duration: 1500,
            iterations: 2
        });
    }
} 