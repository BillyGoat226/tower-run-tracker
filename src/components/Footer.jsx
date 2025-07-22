/* global __APP_VERSION__ */
import React from 'react';

function Footer() {
    const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'N/A';

    return (
        <footer className="bg-gray-800 text-gray-400 p-6 text-center mt-12 dark:bg-gray-950">
            <div className="container mx-auto">
                <p>&copy; {new Date().getFullYear()} Tower Run Tracker. All rights reserved.</p>
                <p className="mt-2 text-sm">
                    Built with React, Tailwind CSS, Chart.js, Cloudflare Pages, D1 & R2.
                    <br />
                    Version: {appVersion}
                </p>
                <div className="mt-4 flex justify-center">
                    <a
                        href="https://ko-fi.com/towerruntrackerapp"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <img
                            height="36"
                            style={{ border: 0, height: '36px' }}
                            src="https://storage.ko-fi.com/cdn/kofi3.png?v=6"
                            alt="Buy Us a Coffee"
                        />
                    </a>
                </div>
            </div>
        </footer>
    );
}

export default Footer;