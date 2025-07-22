import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';

const Modal = ({ isOpen, onClose, title, children, hideClose }) => {
    useEffect(() => {
        const handleEsc = (event) => {
            if (event.keyCode === 27) {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEsc);
        }
        return () => {
            document.removeEventListener('keydown', handleEsc);
        };
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    return ReactDOM.createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
            aria-labelledby="modal-title"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg p-6 bg-white rounded-lg shadow-xl dark:bg-gray-800"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between pb-3 border-b dark:border-gray-700">
                    <h3 id="modal-title" className="text-xl font-semibold text-gray-900 dark:text-white">
                        {title}
                    </h3>
                    {!hideClose && (
                        <button
                            type="button"
                            className="p-1 text-gray-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none"
                            onClick={onClose}
                            aria-label="Close modal"
                        >
                            <XMarkIcon className="w-6 h-6" />
                        </button>
                    )}
                </div>
                <div className="mt-4">
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default Modal;