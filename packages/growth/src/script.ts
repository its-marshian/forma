export const builtWithScript = `
(function () {
    if (typeof window !== 'undefined') {
        // Define custom element
        class BuiltWithLathe extends HTMLElement {
            constructor() {
                super();
                const shadow = this.attachShadow({ mode: 'open' });

                // Create styles
                const style = document.createElement('style');
                style.textContent = \`
                    :host {
                        position: fixed;
                        bottom: 10px;
                        right: 10px;
                        z-index: 9999;
                        display: block;
                    }
                    .badge {
                        background-color: #000;
                        color: #fff;
                        padding: 6px 10px;
                        border-radius: 4px;
                        font-family: Inter, sans-serif;
                        font-size: 12px;
                        font-weight: 400;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        gap: 4px;
                    }
                \`;

                const badge = document.createElement('div');
                badge.className = 'badge';

                const text = document.createElement('span');
                text.textContent = 'Built with Lathe';

                badge.appendChild(text);

                badge.addEventListener('click', () => {
                    window.open('https://getlatheai.com', '_blank');
                });

                badge.addEventListener('mouseenter', () => {
                    badge.style.backgroundColor = '#333';
                });

                badge.addEventListener('mouseleave', () => {
                    badge.style.backgroundColor = '#000';
                });

                shadow.appendChild(style);
                shadow.appendChild(badge);
            }
        }

        // Register custom element
        customElements.define('built-with-lathe', BuiltWithLathe);

        // Run after page load
        window.addEventListener('load', function () {
            // Create and append the custom element
            const badge = document.createElement('built-with-lathe');
            document.body.appendChild(badge);
        });
    }
})();
`;
