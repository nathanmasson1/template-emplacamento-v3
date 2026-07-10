import React, { useEffect, useRef, useState } from 'react';

declare global {
    interface Window {
        tinymce?: any;
        __tinyMceLoadingPromise?: Promise<void>;
        __tinyMceInitPromise?: Promise<void>;
    }
}

const TINYMCE_SCRIPT_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.3/tinymce.min.js';

function loadTinyMce() {
    if (window.tinymce) return Promise.resolve();
    if (window.__tinyMceLoadingPromise) return window.__tinyMceLoadingPromise;

    window.__tinyMceLoadingPromise = new Promise<void>((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(`script[src="${TINYMCE_SCRIPT_SRC}"]`);
        if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', () => reject(new Error('Nao foi possivel carregar o TinyMCE.')), { once: true });
            return;
        }

        const script = document.createElement('script');
        script.src = TINYMCE_SCRIPT_SRC;
        script.referrerPolicy = 'origin';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Nao foi possivel carregar o TinyMCE.'));
        document.head.appendChild(script);
    });

    return window.__tinyMceLoadingPromise;
}

export function TinyMceEditor({
    id = 'contentEditor',
    value,
    onChange,
    height = 600,
    placeholder = 'Escreva o conteudo...',
}: {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    height?: number;
    placeholder?: string;
}) {
    const editorRef = useRef<any>(null);
    const onChangeRef = useRef(onChange);
    const latestValueRef = useRef(value || '');
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        latestValueRef.current = value || '';
        const editor = editorRef.current;
        if (editor && editor.initialized && editor.getContent() !== latestValueRef.current) {
            editor.setContent(latestValueRef.current);
        }
    }, [value]);

    useEffect(() => {
        let cancelled = false;

        const initEditor = async () => {
            await loadTinyMce();
            await (window.__tinyMceInitPromise || Promise.resolve()).catch(() => undefined);
            if (cancelled || !window.tinymce || !document.getElementById(id)) return;

            window.__tinyMceInitPromise = new Promise<void>((resolve, reject) => {
                if (cancelled || !window.tinymce || !document.getElementById(id)) return;
                window.tinymce.remove(`#${id}`);
                const initResult = window.tinymce.init({
                    selector: `#${id}`,
                    convert_urls: false,
                    height,
                    plugins: 'advlist autolink lists link image media table code fullscreen',
                    toolbar: 'undo redo | blocks | bold italic | alignleft aligncenter alignright alignjustify | bullist numlist | link image media | code fullscreen',
                    link_title: false,
                    link_target_list: [
                        { title: 'Nova Aba (_blank)', value: '_blank' },
                        { title: 'Mesma Aba', value: '' },
                    ],
                    link_rel_list: [
                        { title: 'Nenhum', value: '' },
                        { title: 'Nofollow', value: 'nofollow' },
                        { title: 'Noopener Noreferrer', value: 'noopener noreferrer' },
                    ],
                    setup: (editor: any) => {
                        editorRef.current = editor;
                        editor.on('init', () => {
                            editor.setContent(latestValueRef.current || '');
                            resolve();
                        });
                        editor.on('change keyup undo redo setcontent', () => {
                            latestValueRef.current = editor.getContent();
                            onChangeRef.current(latestValueRef.current);
                        });
                    },
                });

                Promise.resolve(initResult).catch(reject);
            });

            await window.__tinyMceInitPromise;
        };

        initEditor().catch((err: Error) => setLoadError(err.message));

        return () => {
            cancelled = true;
            if (window.tinymce) window.tinymce.remove(`#${id}`);
            editorRef.current = null;
        };
    }, [height, id]);

    return (
        <div>
            {loadError && (
                <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                    {loadError} Usando editor simples.
                </div>
            )}
            <textarea
                id={id}
                value={value || ''}
                onChange={e => onChange(e.target.value)}
                className="min-h-[220px] w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                placeholder={placeholder}
            />
        </div>
    );
}
