<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#f7f8fc">
    <meta name="description" content="Convert documents, spreadsheets, presentations, and images with Convertify. Fast, simple tools that keep your files on your device.">
    <title>Convertify — all your files, one simple workspace</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    <header class="site-header">
        <a class="brand" href="./" aria-label="Convertify home">
            <span class="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none"><path d="M16 3.5 19.7 12l8.8 4-8.8 4L16 28.5 12.3 20 3.5 16l8.8-4L16 3.5Z" fill="currentColor"/><circle cx="24.8" cy="7.2" r="2" fill="#A99AFB"/></svg>
            </span>
            <span>convertify</span>
        </a>
        <nav class="main-nav" aria-label="Main navigation">
            <a class="nav-link active" href="#tools">All tools</a>
            <a class="nav-link" href="#how-it-works">How it works</a>
            <a class="nav-link" href="#privacy">Privacy</a>
        </nav>
        <a class="header-cta" href="#converter">Start converting <span aria-hidden="true">↗</span></a>
    </header>

    <main>
        <section class="hero" id="converter">
            <div class="hero-glow hero-glow-one" aria-hidden="true"></div>
            <div class="hero-glow hero-glow-two" aria-hidden="true"></div>
            <div class="hero-layout">
                <div class="hero-copy">
                    <div class="eyebrow"><span class="eyebrow-dot"></span> A little less file friction</div>
                    <h1>Make your files<br>work <span>for you.</span></h1>
                    <p class="hero-description">Convert, organize, and fine-tune your documents in a few clicks. No complicated software, no learning curve.</p>
                    <div class="hero-proof">
                        <div class="proof-avatars" aria-hidden="true"><span>W</span><span>X</span><span>✦</span></div>
                        <p><strong>One workspace.</strong> All your everyday file tools.</p>
                    </div>
                </div>

                <section class="converter-panel" aria-labelledby="upload-heading">
                    <div class="panel-topline">
                        <div class="panel-heading">
                            <span class="panel-step">01</span>
                            <div>
                                <h2 id="upload-heading">Choose what to do</h2>
                                <p>Standard conversions run locally. AI PowerPoint tools send extracted text to your configured provider.</p>
                            </div>
                        </div>
                        <span class="private-badge" id="privacyBadge"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2m-8 0h9v7h-9V7Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span id="privacyLabel">Private</span></span>
                    </div>

                    <label class="select-label" for="toolSelect">I want to</label>
                    <div class="select-wrap">
                        <span class="select-tool-icon" aria-hidden="true">W</span>
                        <select id="toolSelect" aria-label="Choose a conversion tool">
                            <option value="word-pdf">Convert Word to PDF</option>
                            <option value="pdf-word">Convert PDF to Word</option>
                            <option value="pdf-excel">Convert PDF to Excel</option>
                            <option value="excel-pdf">Convert Excel to PDF</option>
                            <option value="ppt-pdf">Convert PowerPoint to PDF</option>
                            <option value="pdf-ppt">Convert PDF to PowerPoint</option>
                            <option value="ai-pdf-ppt">Create AI PowerPoint from PDF</option>
                            <option value="ai-word-ppt">Create AI PowerPoint from Word</option>
                            <option value="jpg-png">Convert JPG to PNG</option>
                            <option value="png-jpg">Convert PNG to JPG</option>
                            <option value="edit-pdf">Add text to a PDF</option>
                        </select>
                        <svg class="select-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </div>

                    <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Choose a file or drop it here">
                        <input type="file" id="fileInput" hidden>
                        <div class="upload-illustration" aria-hidden="true">
                            <span class="upload-file upload-file-back"></span>
                            <span class="upload-file upload-file-front"><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                        </div>
                        <h3 id="dropzone-title">Drop your file here</h3>
                        <p>or <button class="browse-link" id="browseButton" type="button">browse files</button> from your device</p>
                        <span class="file-note" id="fileNote">Up to 25 MB · DOCX files</span>
                    </div>

                    <div class="file-preview" id="filePreview" hidden>
                        <span class="file-type-icon" id="fileTypeIcon">DOC</span>
                        <div class="file-meta"><strong id="fileName"></strong><span id="fileSize"></span></div>
                        <button class="icon-button remove-file" id="removeFile" type="button" aria-label="Remove selected file">×</button>
                    </div>

                    <div class="editor-controls" id="editorControls" hidden>
                        <label for="annotationText">Text to add</label>
                        <input id="annotationText" type="text" maxlength="160" placeholder="Type a note or signature">
                        <div class="editor-row">
                            <label for="annotationPage">Page</label>
                            <select id="annotationPage"><option value="all">Every page</option></select>
                            <label for="annotationSize">Size</label>
                            <select id="annotationSize"><option value="12">Small</option><option value="18" selected>Medium</option><option value="26">Large</option></select>
                        </div>
                    </div>

                    <div class="status-message" id="uploadStatus" role="status" aria-live="polite" hidden></div>
                    <button class="process-button" id="processButton" type="button" disabled>
                        <span id="processButtonLabel">Choose a file to continue</span>
                        <span class="button-arrow" aria-hidden="true">→</span>
                    </button>
                    <p class="processing-note"><span class="shield-icon" aria-hidden="true">✓</span> <span id="processingNoteText">Server-side temporary files are removed after conversion.</span></p>
                </section>
            </div>
            <div class="hero-bottom">
                <span>BUILT FOR THE WAY YOU WORK</span>
                <div class="format-list" aria-label="Supported formats"><span>PDF</span><i></i><span>DOCX</span><i></i><span>XLSX</span><i></i><span>PPTX</span><i></i><span>JPG</span><i></i><span>PNG</span></div>
                <a href="#tools">Explore all tools <span aria-hidden="true">↓</span></a>
            </div>
        </section>

        <section class="tools-section" id="tools">
            <div class="section-heading">
                <div>
                    <span class="section-kicker">THE EVERYDAY ESSENTIALS</span>
                    <h2>One-click tools for <span>busy days.</span></h2>
                    <p>Pick a tool, add your file, and you’re on your way.</p>
                </div>
                <div class="tool-search">
                    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m13.2 13.2 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                    <input type="search" id="toolSearch" placeholder="Find a tool" aria-label="Search tools">
                    <kbd>/</kbd>
                </div>
            </div>

            <div class="tool-filters" role="group" aria-label="Filter tools">
                <button class="filter-chip selected" type="button" data-filter="all">All tools <span>11</span></button>
                <button class="filter-chip" type="button" data-filter="pdf">PDF</button>
                <button class="filter-chip" type="button" data-filter="office">Office</button>
                <button class="filter-chip" type="button" data-filter="image">Images</button>
            </div>

            <div class="tools-grid" id="toolsGrid">
                <button class="tool-card" type="button" data-tool="word-pdf" data-category="office" data-search="word docx pdf convert">
                    <span class="tool-icon word-icon">W</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">WORD DOCUMENTS</span><strong>Word to PDF</strong><span class="tool-description">Convert with LibreOffice to retain document layout and content.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="pdf-word" data-category="pdf office" data-search="pdf word docx convert">
                    <span class="tool-icon pdf-icon">PDF</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">PDF TOOLS</span><strong>PDF to Word</strong><span class="tool-description">Keep page images and add editable OCR text transcripts.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="pdf-excel" data-category="pdf office" data-search="pdf excel xlsx spreadsheet tables">
                    <span class="tool-icon excel-icon">X</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">SPREADSHEETS</span><strong>PDF to Excel</strong><span class="tool-description">Paused to avoid changing table data during conversion.</span>
                    <span class="tool-action">Unavailable for now</span>
                </button>
                <button class="tool-card" type="button" data-tool="excel-pdf" data-category="office" data-search="excel xlsx spreadsheet pdf convert">
                    <span class="tool-icon excel-icon">X</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">SPREADSHEETS</span><strong>Excel to PDF</strong><span class="tool-description">Convert the workbook locally, preserving sheets and their layout.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="ppt-pdf" data-category="office" data-search="powerpoint pptx slides pdf convert">
                    <span class="tool-icon slides-icon">P</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">PRESENTATIONS</span><strong>PowerPoint to PDF</strong><span class="tool-description">Convert with LibreOffice to retain slides, images, and layout.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="pdf-ppt" data-category="pdf office" data-search="pdf powerpoint pptx slides convert">
                    <span class="tool-icon slides-icon">P</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">PRESENTATIONS</span><strong>PDF to PowerPoint</strong><span class="tool-description">Preserve page images and include editable text transcripts.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="ai-pdf-ppt" data-category="pdf office" data-search="ai pdf powerpoint presentation">
                    <span class="tool-icon slides-icon">✦</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">AI PRESENTATIONS</span><strong>AI PDF to PowerPoint</strong><span class="tool-description">Turn extracted PDF text and tables into editable slides.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="ai-word-ppt" data-category="office" data-search="ai word docx powerpoint presentation">
                    <span class="tool-icon slides-icon">✦</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">AI PRESENTATIONS</span><strong>AI Word to PowerPoint</strong><span class="tool-description">Create editable slides from Word text, tables, and images.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="jpg-png" data-category="image" data-search="jpg jpeg png image convert">
                    <span class="tool-icon image-icon">J<span>→</span>P</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">IMAGE TOOLS</span><strong>JPG to PNG</strong><span class="tool-description">Switch to crisp PNG images with transparency support.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card" type="button" data-tool="png-jpg" data-category="image" data-search="png jpg jpeg image convert">
                    <span class="tool-icon image-icon">P<span>→</span>J</span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">IMAGE TOOLS</span><strong>PNG to JPG</strong><span class="tool-description">JPEG compression is lossy; transparent areas turn white.</span>
                    <span class="tool-action">Open tool <span aria-hidden="true">→</span></span>
                </button>
                <button class="tool-card editor-card" type="button" data-tool="edit-pdf" data-category="pdf" data-search="edit pdf text annotation signature">
                    <span class="tool-icon edit-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5 4 4M4 20l4.3-.9L19 8.4a2.1 2.1 0 0 0-3-3L5.3 16.1 4 20Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="tool-card-arrow" aria-hidden="true">↗</span>
                    <span class="tool-category">PDF TOOLS</span><strong>Add text to PDF</strong><span class="tool-description">Add a note, label, or signature to every page or one page.</span>
                    <span class="tool-action">Open editor <span aria-hidden="true">→</span></span>
                </button>
            </div>
            <p class="empty-search" id="emptySearch" hidden>No tools match that search. Try another word.</p>
        </section>

        <section class="steps-section" id="how-it-works">
            <div class="steps-intro">
                <span class="section-kicker">NO DETOURS, JUST DONE</span>
                <h2>Three steps.<br><span>That’s all.</span></h2>
                <p>No account or software install needed. Just the tool you need, right when you need it.</p>
            </div>
            <div class="steps-list">
                <article class="step-item"><span class="step-number">01</span><div><h3>Choose your tool</h3><p>Pick the format or PDF edit you need from the list.</p></div><span class="step-symbol">⌕</span></article>
                <article class="step-item"><span class="step-number">02</span><div><h3>Add your file</h3><p>Browse your device or simply drop a file into the box.</p></div><span class="step-symbol">⇧</span></article>
                <article class="step-item"><span class="step-number">03</span><div><h3>Download and go</h3><p>Your finished file is ready to save as soon as it’s processed.</p></div><span class="step-symbol">↓</span></article>
            </div>
        </section>

        <section class="privacy-banner" id="privacy">
            <div class="privacy-symbol" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 3.5 26 7v7.4c0 6.2-4 11.6-10 14.1-6-2.5-10-7.9-10-14.1V7l10-3.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m11.5 16 3 3 6-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
            <div><span class="section-kicker">YOUR FILES ARE YOURS</span><h2>Clear control over your files.</h2><p>Standard conversions run on this server or in your browser. AI presentation tools send extracted text and tables to the configured hosted provider; source images stay in your browser.</p></div>
            <span class="privacy-check"><span>✓</span> AI data sharing is disclosed</span>
        </section>
    </main>

    <footer class="site-footer">
        <a class="brand footer-brand" href="./"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 3.5 19.7 12l8.8 4-8.8 4L16 28.5 12.3 20 3.5 16l8.8-4L16 3.5Z" fill="currentColor"/><circle cx="24.8" cy="7.2" r="2" fill="#A99AFB"/></svg></span><span>convertify</span></a>
        <p>Useful little tools for your everyday files.</p>
        <span class="footer-copyright">© 2026 Convertify</span>
    </footer>
    <script src="assets/js/config.js"></script>
    <script src="assets/js/script.js"></script>
</body>
</html>
