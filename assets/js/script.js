(function () {
    "use strict";

    const toolSelect = document.getElementById("toolSelect");
    const fileInput = document.getElementById("fileInput");
    const dropzone = document.getElementById("dropzone");
    const uploadStatus = document.getElementById("uploadStatus");
    const processButton = document.getElementById("processButton");
    const processButtonLabel = document.getElementById("processButtonLabel");
    const filePreview = document.getElementById("filePreview");
    const editorControls = document.getElementById("editorControls");
    const annotationPage = document.getElementById("annotationPage");
    const selectedToolIcon = document.querySelector(".select-tool-icon");
    const fileNote = document.getElementById("fileNote");
    const privacyLabel = document.getElementById("privacyLabel");
    const processingNoteText = document.getElementById("processingNoteText");
    const maxFileSize = 25 * 1024 * 1024;
    const apiBaseUrl = (window.CONVERTIFY_API_BASE_URL || "").replace(/\/+$/, "");
    const libraries = {};
    let selectedFile = null;
    let pdfPageCount = 0;
    let isProcessing = false;
    let unicodeFontPromise = null;

    const tools = {
        "word-pdf": { label: "Convert Word to PDF", accepts: [".docx"], note: "Up to 25 MB · DOCX files", output: "PDF", server: true },
        "pdf-word": { label: "Convert PDF to Word", accepts: [".pdf"], note: "Up to 25 MB · PDF files · editable text transcript", output: "DOCX", editableTranscript: true },
        "pdf-excel": { label: "Convert PDF to Excel", accepts: [".pdf"], note: "Up to 25 MB · PDF files", output: "XLSX", unavailableMessage: "To protect your data, PDF-to-Excel conversion is paused: this server cannot reliably preserve PDF tables as spreadsheet cells." },
        "excel-pdf": { label: "Convert Excel to PDF", accepts: [".xlsx", ".xls", ".csv"], note: "Up to 25 MB · XLSX, XLS, or CSV files", output: "PDF", server: true },
        "ppt-pdf": { label: "Convert PowerPoint to PDF", accepts: [".pptx"], note: "Up to 25 MB · PPTX files", output: "PDF", server: true },
        "pdf-ppt": { label: "Convert PDF to PowerPoint", accepts: [".pdf"], note: "Up to 25 MB · PDF files · editable text slides", output: "PPTX", editableTranscript: true },
        "ai-pdf-ppt": { label: "Create AI PowerPoint from PDF", accepts: [".pdf"], note: "Up to 25 MB · PDF files", output: "PPTX", aiPresentation: true },
        "ai-word-ppt": { label: "Create AI PowerPoint from Word", accepts: [".docx"], note: "Up to 25 MB · DOCX files", output: "PPTX", aiPresentation: true },
        "jpg-png": { label: "Convert JPG to PNG", accepts: [".jpg", ".jpeg"], note: "Up to 25 MB · JPG or JPEG images", output: "PNG" },
        "png-jpg": { label: "Convert PNG to JPG", accepts: [".png"], note: "PNG · JPEG is lossy; transparency becomes white", output: "JPG" },
        "edit-pdf": { label: "Add text to PDF", accepts: [".pdf"], note: "Up to 25 MB · PDF files", output: "PDF" }
    };

    const toolColors = {
        "word-pdf": ["W", "#4b76d1"],
        "pdf-word": ["PDF", "#d34b60"],
        "pdf-excel": ["X", "#3d9b74"],
        "excel-pdf": ["X", "#3d9b74"],
        "ppt-pdf": ["P", "#df8d4a"],
        "pdf-ppt": ["P", "#df8d4a"],
        "ai-pdf-ppt": ["AI", "#6f5ce7"],
        "ai-word-ppt": ["AI", "#6f5ce7"],
        "jpg-png": ["J", "#3d8eae"],
        "png-jpg": ["P", "#3d8eae"],
        "edit-pdf": ["PDF", "#7771ce"]
    };

    function currentTool() {
        return tools[toolSelect.value];
    }

    function apiUrl(path) {
        return apiBaseUrl ? apiBaseUrl + "/" + path : path;
    }

    function showStatus(message, type) {
        uploadStatus.textContent = message;
        uploadStatus.className = "status-message" + (type ? " " + type : "");
        uploadStatus.hidden = false;
    }

    function clearStatus() {
        uploadStatus.textContent = "";
        uploadStatus.className = "status-message";
        uploadStatus.hidden = true;
    }

    function extensionOf(name) {
        const index = name.lastIndexOf(".");
        return index < 0 ? "" : name.slice(index).toLowerCase();
    }

    function formatBytes(bytes) {
        return bytes < 1024 * 1024
            ? (bytes / 1024).toFixed(0) + " KB"
            : (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    function updateButton() {
        const tool = currentTool();
        processButton.disabled = !selectedFile || isProcessing || !!tool.unavailableMessage;
        processButtonLabel.textContent = isProcessing
            ? "Working on your file..."
            : tool.unavailableMessage
                ? "Unavailable to protect your data"
            : selectedFile
                ? (toolSelect.value === "edit-pdf" ? "Apply changes & download" : "Convert & download")
                : "Choose a file to continue";
    }

    function updateTool() {
        const tool = currentTool();
        const colors = toolColors[toolSelect.value];
        fileInput.accept = tool.accepts.join(",");
        fileNote.textContent = tool.note;
        selectedToolIcon.textContent = colors[0];
        selectedToolIcon.style.backgroundColor = colors[1];
        privacyLabel.textContent = tool.aiPresentation ? "Hosted AI" : "Private";
        processingNoteText.textContent = tool.aiPresentation
            ? "Extracted text and tables are sent to the configured AI provider; original images stay in your browser."
            : "Server-side temporary files are removed after conversion.";
        editorControls.hidden = toolSelect.value !== "edit-pdf" || !selectedFile;
        clearStatus();
        if (selectedFile && !tool.accepts.includes(extensionOf(selectedFile.name))) {
            selectedFile = null;
            filePreview.hidden = true;
            dropzone.hidden = false;
            editorControls.hidden = true;
            showStatus("This file doesn’t match the selected tool. Choose a " + tool.accepts.join(" or ") + " file.", "error");
        } else if (tool.unavailableMessage) {
            showStatus(tool.unavailableMessage, "warning");
        } else if (selectedFile && tool.aiPresentation) {
            showStatus("AI receives extracted text and tables. Original images stay in your browser; review all generated slides.", "warning");
        } else if (selectedFile && tool.editableTranscript) {
            showStatus("Each PDF page is preserved as an image, with an editable text transcript on the following page or slide. OCR may need review.", "warning");
        } else if (selectedFile && toolSelect.value === "png-jpg") {
            showStatus("JPEG compression changes image data; transparent areas will be filled with white. Your PNG original stays unchanged.", "warning");
        }
        updateButton();
    }

    function loadFile(file) {
        if (!file) return;
        clearStatus();
        const tool = currentTool();
        const extension = extensionOf(file.name);
        if (!tool.accepts.includes(extension)) {
            showStatus("This tool accepts " + tool.accepts.join(", ") + " files. Please choose a compatible file.", "error");
            return;
        }
        if (file.size === 0) {
            showStatus("This file is empty. Choose another file to continue.", "error");
            return;
        }
        if (file.size > maxFileSize) {
            showStatus("This file is larger than the 25 MB limit. Choose a smaller file.", "error");
            return;
        }

        selectedFile = file;
        pdfPageCount = 0;
        document.getElementById("fileName").textContent = file.name;
        document.getElementById("fileSize").textContent = formatBytes(file.size);
        document.getElementById("fileTypeIcon").textContent = extension.slice(1).toUpperCase().slice(0, 4);
        filePreview.hidden = false;
        dropzone.hidden = true;
        editorControls.hidden = toolSelect.value !== "edit-pdf";
        annotationPage.innerHTML = '<option value="all">Every page</option>';
        updateButton();
        if (toolSelect.value === "edit-pdf") {
            inspectPdfPages(file).catch(function () {
                showStatus("Couldn’t read this PDF. Check that it opens correctly and try again.", "error");
            });
        } else if (tool.unavailableMessage) {
            showStatus(tool.unavailableMessage, "warning");
        } else if (tool.aiPresentation) {
            showStatus("AI receives extracted text and tables. Original images stay in your browser; review all generated slides.", "warning");
        } else if (tool.editableTranscript) {
            showStatus("Each PDF page is preserved as an image, with an editable text transcript on the following page or slide. OCR may need review.", "warning");
        } else if (toolSelect.value === "png-jpg") {
            showStatus("JPEG compression changes image data; transparent areas will be filled with white. Your PNG original stays unchanged.", "warning");
        }
    }

    async function loadScript(name, url, globalName) {
        if (window[globalName]) return window[globalName];
        if (!libraries[name]) {
            libraries[name] = new Promise(function (resolve, reject) {
                const script = document.createElement("script");
                script.src = url;
                script.async = true;
                script.onload = function () {
                    if (window[globalName]) resolve(window[globalName]);
                    else reject(new Error("The " + name + " library did not initialize."));
                };
                script.onerror = function () {
                    delete libraries[name];
                    reject(new Error("Couldn’t load the " + name + " conversion library. Check your internet connection and try again."));
                };
                document.head.appendChild(script);
            });
        }
        return libraries[name];
    }

    function loadZip() {
        return loadScript("ZIP", "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js", "JSZip");
    }

    function loadTesseract() {
        return loadScript("OCR", "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", "Tesseract");
    }

    function loadPptxGenJS() {
        return loadScript("PowerPoint", "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js", "PptxGenJS");
    }

    function loadPdfLib() {
        return loadScript("PDF", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js", "PDFLib");
    }

    async function embedUnicodeFont(pdf) {
        const [pdfLib, fontkit] = await Promise.all([
            loadPdfLib(),
            loadScript("font", "https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js", "fontkit")
        ]);
        if (!unicodeFontPromise) {
            unicodeFontPromise = fetch("https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf")
                .then(function (response) {
                    if (!response.ok) throw new Error("Couldn’t load the document font needed for Unicode characters.");
                    return response.arrayBuffer();
                })
                .catch(function (error) {
                    unicodeFontPromise = null;
                    throw error;
                });
        }
        pdf.registerFontkit(fontkit);
        const fontBytes = await unicodeFontPromise;
        return pdf.embedFont(fontBytes, { subset: true });
    }

    function loadPdfJs() {
        return loadScript("PDF reader", "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js", "pdfjsLib").then(function (lib) {
            lib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js";
            return lib;
        });
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function outputName(suffix, extension) {
        const base = selectedFile.name.replace(/\.[^.]+$/, "");
        return base + "-" + suffix + "." + extension;
    }

    function escapeXml(value) {
        return String(value).replace(/[<>&'"]/g, function (char) {
            return { "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[char];
        });
    }

    async function imageConversion(file, format) {
        const image = new Image();
        const objectUrl = URL.createObjectURL(file);
        try {
            await new Promise(function (resolve, reject) {
                image.onload = resolve;
                image.onerror = function () { reject(new Error("Couldn’t read this image. Choose a valid JPG or PNG file.")); };
                image.src = objectUrl;
            });
            const canvas = document.createElement("canvas");
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Your browser couldn’t start image conversion.");
            if (format === "image/jpeg") {
                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, canvas.width, canvas.height);
            }
            context.drawImage(image, 0, 0);
            const blob = await new Promise(function (resolve) {
                canvas.toBlob(resolve, format, format === "image/jpeg" ? 0.92 : undefined);
            });
            if (!blob) throw new Error("Couldn’t create the converted image. Try a smaller file.");
            return blob;
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }

    function groupPdfTextLines(items) {
        const groups = [];
        items.forEach(function (item) {
            if (!item.str || !item.str.trim()) return;
            const baseline = item.transform[5];
            let group = groups.find(function (candidate) {
                return Math.abs(candidate.baseline - baseline) <= Math.max(2, item.height * 0.25);
            });
            if (!group) {
                group = { baseline: baseline, parts: [] };
                groups.push(group);
            }
            group.parts.push({ x: item.transform[4], text: item.str });
        });

        return groups
            .sort(function (first, second) { return second.baseline - first.baseline; })
            .map(function (group) {
                return group.parts
                    .sort(function (first, second) { return first.x - second.x; })
                    .map(function (part) { return part.text; })
                    .join(" ")
                    .trim();
            })
            .filter(Boolean);
    }

    async function renderPdfPages(file) {
        const pdfjs = await loadPdfJs();
        const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        if (pdf.numPages > 60) {
            throw new Error("This PDF has more than 60 pages. Split it into smaller files to avoid an incomplete conversion.");
        }

        const pages = [];
        let ocrWorker = null;
        try {
            for (let index = 1; index <= pdf.numPages; index += 1) {
                const page = await pdf.getPage(index);
                const viewport = page.getViewport({ scale: 1 });
                const scale = Math.min(2, 1600 / Math.max(viewport.width, viewport.height));
                const renderViewport = page.getViewport({ scale: scale });
                const canvas = document.createElement("canvas");
                canvas.width = Math.ceil(renderViewport.width);
                canvas.height = Math.ceil(renderViewport.height);
                const context = canvas.getContext("2d", { alpha: false });
                if (!context) throw new Error("Your browser couldn’t prepare a page image.");

                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, canvas.width, canvas.height);
                await page.render({
                    canvasContext: context,
                    viewport: renderViewport,
                    background: "#ffffff"
                }).promise;

                const image = await new Promise(function (resolve) {
                    canvas.toBlob(resolve, "image/png");
                });
                if (!image) throw new Error("A PDF page couldn’t be preserved. Your original file is unchanged.");

                let lines = groupPdfTextLines((await page.getTextContent()).items);
                if (lines.length === 0) {
                    const tesseract = await loadTesseract();
                    if (!ocrWorker) ocrWorker = await tesseract.createWorker("eng");
                    const recognition = await ocrWorker.recognize(canvas);
                    lines = recognition.data.lines
                        .map(function (line) { return line.text.trim(); })
                        .filter(Boolean);
                }

                pages.push({
                    bytes: new Uint8Array(await image.arrayBuffer()),
                    width: viewport.width,
                    height: viewport.height,
                    lines: lines
                });
                canvas.width = 0;
                canvas.height = 0;
                page.cleanup();
            }
        } finally {
            if (ocrWorker) await ocrWorker.terminate();
        }

        return pages;
    }

    function docxPageDrawing(page, index) {
        const margin = 7.2;
        const scale = Math.min((page.width - margin * 2) / page.width, (page.height - margin * 2) / page.height);
        const width = Math.round(page.width * scale * 12700);
        const height = Math.round(page.height * scale * 12700);
        const relationshipId = "rId" + (index + 1);
        return '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + width + '" cy="' + height + '"/><wp:docPr id="' + (index + 1) + '" name="PDF page ' + (index + 1) + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + (index + 1) + '" name="PDF page ' + (index + 1) + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + relationshipId + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + width + '" cy="' + height + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
    }

    function docxEditableText(page, index) {
        const heading = '<w:p><w:pPr><w:pageBreakBefore w:val="true"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>Editable text transcript - Page ' + (index + 1) + '</w:t></w:r></w:p>';
        const lines = page.lines.length
            ? page.lines
            : ["No text could be recognized on this page. The original page image is preserved above."];
        return heading + lines.map(function (line) {
            return '<w:p><w:r><w:t xml:space="preserve">' + escapeXml(line) + '</w:t></w:r></w:p>';
        }).join("");
    }

    async function pdfPagesToWord() {
        const pages = await renderPdfPages(selectedFile);
        const JSZip = await loadZip();
        const zip = new JSZip();
        const pageWidth = Math.round(pages[0].width * 20);
        const pageHeight = Math.round(pages[0].height * 20);
        const relationships = pages.map(function (page, index) {
            return '<Relationship Id="rId' + (index + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/page-' + (index + 1) + '.png"/>';
        }).join("");
        const pageContents = pages.map(function (page, index) {
            zip.folder("word/media").file("page-" + (index + 1) + ".png", page.bytes);
            return docxPageDrawing(page, index)
                + docxEditableText(page, index)
                + (index < pages.length - 1 ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : "");
        }).join("");

        zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
        zip.folder("_rels").file(".rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
        zip.folder("word").folder("_rels").file("document.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + relationships + "</Relationships>");
        zip.folder("word").file("document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' + pageContents + '<w:sectPr><w:pgSz w:w="' + pageWidth + '" w:h="' + pageHeight + '"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>');
        return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    }

    function pptxPageXml(page, index) {
        const slideWidth = 12192000;
        const slideHeight = 6858000;
        const scale = Math.min(slideWidth / page.width, slideHeight / page.height);
        const width = Math.round(page.width * scale);
        const height = Math.round(page.height * scale);
        const x = Math.round((slideWidth - width) / 2);
        const y = Math.round((slideHeight - height) / 2);
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvGrpSpPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:pic><p:nvPicPr><p:cNvPr id="2" name="PDF page ' + (index + 1) + '"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + width + '" cy="' + height + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
    }

    async function legacyPdfPagesToPowerPoint() {
        const pages = await renderPdfPages(selectedFile);
        const JSZip = await loadZip();
        const zip = new JSZip();
        const slideWidth = 12192000;
        const slideHeight = 6858000;
        const contentTypes = [
            '<Default Extension="png" ContentType="image/png"/>',
            '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
            '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
            '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
            '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
        ];
        const slideIds = [];
        const presentationRelations = ['<Relationship Id="rIdMaster" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>'];

        pages.forEach(function (page, index) {
            const number = index + 1;
            contentTypes.push('<Override PartName="/ppt/slides/slide' + number + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
            slideIds.push('<p:sldId id="' + (255 + number) + '" r:id="rId' + number + '"/>');
            presentationRelations.push('<Relationship Id="rId' + number + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + number + '.xml"/>');
            zip.folder("ppt/media").file("page-" + number + ".png", page.bytes);
            zip.folder("ppt/slides").file("slide" + number + ".xml", pptxPageXml(page, index));
            zip.folder("ppt/slides/_rels").file("slide" + number + ".xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/page-' + number + '.png"/></Relationships>');
        });

        zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + contentTypes.join("") + "</Types>");
        zip.folder("_rels").file(".rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>');
        zip.folder("ppt").file("presentation.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdMaster"/></p:sldMasterIdLst><p:sldIdLst>' + slideIds.join("") + '</p:sldIdLst><p:sldSz cx="' + slideWidth + '" cy="' + slideHeight + '" type="wide"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
        zip.folder("ppt").folder("_rels").file("presentation.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + presentationRelations.join("") + "</Relationships>");
        zip.folder("ppt/slideMasters").file("slideMaster1.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld name="Master"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvGrpSpPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="1" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>');
        zip.folder("ppt/slideMasters/_rels").file("slideMaster1.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>');
        zip.folder("ppt/slideLayouts").file("slideLayout1.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvGrpSpPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>');
        zip.folder("ppt/slideLayouts/_rels").file("slideLayout1.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>');
        zip.folder("ppt/theme").file("theme1.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Convertify"><a:themeElements><a:clrScheme name="Convertify"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="202139"/></a:dk2><a:lt2><a:srgbClr val="F7F8FC"/></a:lt2><a:accent1><a:srgbClr val="6F5CE7"/></a:accent1><a:accent2><a:srgbClr val="4B76D1"/></a:accent2><a:accent3><a:srgbClr val="3D9B74"/></a:accent3><a:accent4><a:srgbClr val="DF8D4A"/></a:accent4><a:accent5><a:srgbClr val="D34B60"/></a:accent5><a:accent6><a:srgbClr val="3D8EAE"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Convertify"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Convertify"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>');
        return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    }

    function pngDataUrl(bytes) {
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
            binary += String.fromCharCode.apply(null, bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
        }
        return "data:image/png;base64," + btoa(binary);
    }

    async function pdfPagesToPowerPoint() {
        const pages = await renderPdfPages(selectedFile);
        const PptxGenJS = await loadPptxGenJS();
        const presentation = new PptxGenJS();
        const slideWidth = 13.333;
        const slideHeight = 7.5;
        presentation.layout = "LAYOUT_WIDE";
        presentation.author = "Convertify";
        presentation.subject = "PDF conversion with editable text transcripts";

        pages.forEach(function (page, index) {
            const imageSlide = presentation.addSlide();
            const imageScale = Math.min(slideWidth / page.width, slideHeight / page.height);
            const imageWidth = page.width * imageScale;
            const imageHeight = page.height * imageScale;
            imageSlide.background = { color: "FFFFFF" };
            imageSlide.addImage({
                data: pngDataUrl(page.bytes),
                x: (slideWidth - imageWidth) / 2,
                y: (slideHeight - imageHeight) / 2,
                w: imageWidth,
                h: imageHeight
            });

            const textSlide = presentation.addSlide();
            textSlide.addText("Editable text transcript - Page " + (index + 1), {
                x: 0.5,
                y: 0.3,
                w: 12.3,
                h: 0.45,
                fontFace: "Arial",
                fontSize: 18,
                bold: true,
                margin: 0
            });
            textSlide.addText(page.lines.length
                ? page.lines.join("\n")
                : "No text could be recognized on this page. The original page image is on the previous slide.", {
                x: 0.5,
                y: 0.95,
                w: 12.3,
                h: 6.1,
                fontFace: "Arial",
                fontSize: 12,
                color: "202139",
                valign: "top",
                margin: 0.08,
                fit: "shrink"
            });
        });

        return presentation.write({ outputType: "blob" });
    }

    async function inspectPdfPages(file) {
        const pdfjs = await loadPdfJs();
        const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        if (selectedFile !== file) return;
        pdfPageCount = pdf.numPages;
        annotationPage.innerHTML = '<option value="all">Every page</option>';
        for (let page = 1; page <= pdfPageCount; page += 1) {
            const option = document.createElement("option");
            option.value = String(page);
            option.textContent = "Page " + page;
            annotationPage.appendChild(option);
        }
        showStatus("Ready to add text to " + pdfPageCount + (pdfPageCount === 1 ? " page." : " pages."), "success");
    }

    async function editPdf() {
        const text = document.getElementById("annotationText").value.trim();
        if (!text) throw new Error("Type the text you want to add before continuing.");
        const { PDFDocument, rgb } = await loadPdfLib();
        const pdf = await PDFDocument.load(await selectedFile.arrayBuffer());
        const font = await embedUnicodeFont(pdf);
        const pages = pdf.getPages();
        if (annotationPage.value !== "all") {
            const pageIndex = Number(annotationPage.value) - 1;
            if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= pages.length) {
                throw new Error("The selected page no longer exists in this PDF. Please choose a page again.");
            }
            const page = pages[pageIndex];
            const width = page.getWidth();
            page.drawText(text, {
                x: 42, y: 42,
                size: Number(document.getElementById("annotationSize").value),
                font: font, color: rgb(0.35, 0.29, 0.75),
                maxWidth: Math.max(100, width - 84)
            });
        } else {
            pages.forEach(function (page) {
                page.drawText(text, {
                    x: 42, y: 42,
                    size: Number(document.getElementById("annotationSize").value),
                    font: font, color: rgb(0.35, 0.29, 0.75),
                    maxWidth: Math.max(100, page.getWidth() - 84)
                });
            });
        }
        return new Blob([await pdf.save()], { type: "application/pdf" });
    }

    async function convertOnServer(tool) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("tool", toolSelect.value);

        const response = await fetch(apiUrl("includes/convert.php"), {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            let message = "The server couldn’t convert this file. Your original remains unchanged.";
            try {
                const result = await response.json();
                if (result.message) message = result.message;
            } catch (error) {
                console.error("Could not read the conversion error response:", error);
            }
            throw new Error(message);
        }

        const blob = await response.blob();
        const disposition = response.headers.get("Content-Disposition") || "";
        const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        const quotedName = disposition.match(/filename="([^"]+)"/i);
        const name = encodedName
            ? decodeURIComponent(encodedName[1])
            : quotedName
                ? quotedName[1]
                : outputName("converted", "pdf");
        return { blob: blob, name: name };
    }

    function wordXmlText(element) {
        return Array.from(element.getElementsByTagNameNS("http://schemas.openxmlformats.org/wordprocessingml/2006/main", "t"))
            .map(function (node) { return node.textContent; })
            .join("");
    }

    function normalizedZipPath(path) {
        const parts = [];
        path.split("/").forEach(function (part) {
            if (!part || part === ".") return;
            if (part === "..") parts.pop();
            else parts.push(part);
        });
        return parts.join("/");
    }

    async function readWordImages(zip, documentXml) {
        const relsFile = zip.file("word/_rels/document.xml.rels");
        if (!relsFile) return [];
        const relsXml = new DOMParser().parseFromString(await relsFile.async("text"), "application/xml");
        const relationships = {};
        Array.from(relsXml.getElementsByTagNameNS("http://schemas.openxmlformats.org/package/2006/relationships", "Relationship"))
            .forEach(function (relation) {
                relationships[relation.getAttribute("Id")] = relation.getAttribute("Target");
            });

        const images = [];
        const embeds = Array.from(documentXml.getElementsByTagNameNS("*", "blip"));
        for (const embed of embeds) {
            const relationshipId = embed.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed");
            const target = relationships[relationshipId];
            if (!target) continue;
            const path = normalizedZipPath("word/" + target);
            const file = zip.file(path);
            if (!file) continue;
            const extension = path.split(".").pop().toLowerCase();
            const mimeType = extension === "jpg" || extension === "jpeg"
                ? "image/jpeg"
                : extension === "gif"
                    ? "image/gif"
                    : extension === "bmp"
                        ? "image/bmp"
                        : extension === "svg"
                            ? "image/svg+xml"
                            : "image/png";
            let data = "data:" + mimeType + ";base64," + await file.async("base64");
            const image = new Image();
            await new Promise(function (resolve, reject) {
                image.onload = resolve;
                image.onerror = function () { reject(new Error("A Word image could not be decoded for the presentation.")); };
                image.src = data;
            });
            let width = image.naturalWidth;
            let height = image.naturalHeight;
            if (mimeType === "image/svg+xml") {
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext("2d");
                if (!context) throw new Error("Your browser could not prepare a Word image.");
                context.drawImage(image, 0, 0);
                data = canvas.toDataURL("image/png");
            }
            images.push({ data: data, width: width, height: height });
        }
        return images;
    }

    async function extractWordContent(file) {
        const JSZip = await loadZip();
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const documentFile = zip.file("word/document.xml");
        if (!documentFile) throw new Error("This DOCX file is missing its document content.");
        const documentXml = new DOMParser().parseFromString(await documentFile.async("text"), "application/xml");
        if (documentXml.getElementsByTagName("parsererror").length) {
            throw new Error("The Word document content could not be read.");
        }

        const namespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
        const body = documentXml.getElementsByTagNameNS(namespace, "body")[0];
        if (!body) throw new Error("This Word file does not contain a readable document body.");
        const blocks = [];
        Array.from(body.children).forEach(function (element) {
            if (element.localName === "p") {
                const text = wordXmlText(element).trim();
                if (text) blocks.push({ type: "text", text: text });
            } else if (element.localName === "tbl") {
                const rows = Array.from(element.getElementsByTagNameNS(namespace, "tr")).map(function (row) {
                    return Array.from(row.getElementsByTagNameNS(namespace, "tc")).map(function (cell) {
                        return wordXmlText(cell).trim();
                    });
                }).filter(function (row) { return row.some(Boolean); });
                if (rows.length) blocks.push({ type: "table", rows: rows });
            }
        });
        const images = await readWordImages(zip, documentXml);
        if (!blocks.length && !images.length) throw new Error("No readable text, tables, or images were found in this Word file.");
        if (!blocks.length) {
            blocks.push({ type: "text", text: "This document contains images but no extractable text. Do not invent document content." });
        }
        return { blocks: blocks, images: images, pages: [] };
    }

    async function extractPdfContent(file) {
        const pages = await renderPdfPages(file);
        const blocks = pages.map(function (page, index) {
            return { type: "text", page: index + 1, text: page.lines.join("\n") };
        }).filter(function (block) { return block.text.trim(); });
        if (!blocks.length) {
            blocks.push({ type: "text", text: "This PDF contains images but no extractable text. Do not invent document content." });
        }
        return {
            blocks: blocks,
            images: [],
            pages: pages
        };
    }

    function blockText(block) {
        if (block.type === "table") {
            return block.rows.map(function (row) { return row.join(" | "); }).join("\n");
        }
        return block.text || "";
    }

    function slideText(slides) {
        return slides.map(function (slide) {
            return [slide.title].concat((slide.blocks || []).map(function (block) {
                return block.type === "table"
                    ? (block.rows || []).map(function (row) { return row.join(" "); }).join(" ")
                    : block.text || "";
            })).join(" ");
        }).join(" ");
    }

    function sourceIsCovered(blocks, slides) {
        const required = blocks.map(blockText).join(" ").toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
        const actual = slideText(slides).toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
        const counts = new Map();
        actual.forEach(function (token) { counts.set(token, (counts.get(token) || 0) + 1); });
        for (const token of required) {
            const count = counts.get(token) || 0;
            if (!count) return false;
            counts.set(token, count - 1);
        }
        return true;
    }

    function fitImage(slide, image) {
        const box = { x: 0.5, y: 0.65, w: 12.3, h: 6.2 };
        const scale = Math.min(box.w / image.width, box.h / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        slide.addImage({
            data: image.data || pngDataUrl(image.bytes),
            x: box.x + (box.w - width) / 2,
            y: box.y + (box.h - height) / 2,
            w: width,
            h: height
        });
    }

    function addSourceAppendix(presentation, blocks) {
        let textLines = [];
        let textLength = 0;
        let textSlideNumber = 1;
        function flushText() {
            if (!textLines.length) return;
            const slide = presentation.addSlide();
            slide.addText("Original source text - Part " + textSlideNumber, {
                x: 0.5, y: 0.3, w: 12.3, h: 0.45, fontFace: "Arial", fontSize: 18, bold: true, margin: 0
            });
            slide.addText(textLines.join("\n\n"), {
                x: 0.5, y: 1, w: 12.3, h: 5.9, fontFace: "Arial", fontSize: 12,
                color: "202139", valign: "top", margin: 0.08, fit: "shrink"
            });
            textLines = [];
            textLength = 0;
            textSlideNumber += 1;
        }
        blocks.forEach(function (block) {
            if (block.type === "table") {
                flushText();
                for (let offset = 0; offset < block.rows.length; offset += 25) {
                    const slide = presentation.addSlide();
                    slide.addText("Original source table", {
                        x: 0.5, y: 0.3, w: 12.3, h: 0.45, fontFace: "Arial", fontSize: 18, bold: true, margin: 0
                    });
                    slide.addTable(block.rows.slice(offset, offset + 25).map(function (row) {
                    return row.map(function (cell) { return String(cell); });
                    }), {
                        x: 0.5, y: 1, w: 12.3, fontFace: "Arial", fontSize: 12,
                        border: { type: "solid", color: "D7DBE8", pt: 0.75 },
                        margin: 0.08
                    });
                }
                return;
            }

            const text = block.text || "";
            for (let offset = 0; offset < text.length; offset += 2500) {
                const chunk = text.slice(offset, offset + 2500);
                if (textLength + chunk.length > 2800) flushText();
                textLines.push(chunk);
                textLength += chunk.length;
            }
        });
        flushText();
    }

    function addAiSlides(presentation, slides) {
        slides.forEach(function (sourceSlide) {
            const slide = presentation.addSlide();
            slide.addText(sourceSlide.title || "Presentation", {
                x: 0.5, y: 0.3, w: 12.3, h: 0.55, fontFace: "Arial", fontSize: 24, bold: true, margin: 0
            });
            let y = 1.05;
            (sourceSlide.blocks || []).forEach(function (block) {
                if (block.type === "table" && Array.isArray(block.rows) && block.rows.length) {
                    const rows = block.rows.map(function (row) {
                        return row.map(function (cell) { return String(cell); });
                    });
                    slide.addTable(rows, {
                        x: 0.6, y: y, w: 12.1, fontFace: "Arial", fontSize: 13,
                        border: { type: "solid", color: "D7DBE8", pt: 0.75 }, margin: 0.08
                    });
                    y += Math.min(3.2, 0.38 * rows.length + 0.4);
                } else if (block.type === "text" && typeof block.text === "string" && block.text.trim()) {
                    const height = Math.min(2.2, Math.max(0.55, Math.ceil(block.text.length / 95) * 0.35));
                    slide.addText(block.text, {
                        x: 0.65, y: y, w: 12, h: height, fontFace: "Arial", fontSize: 17,
                        color: "202139", valign: "top", margin: 0.04, fit: "shrink"
                    });
                    y += height + 0.12;
                }
            });
        });
    }

    async function convertWithAi() {
        const content = extensionOf(selectedFile.name) === ".pdf"
            ? await extractPdfContent(selectedFile)
            : await extractWordContent(selectedFile);
        if (!content.blocks.length) {
            throw new Error("No text or tables could be extracted. The original file is unchanged.");
        }
        showStatus("Sending extracted text and tables to the configured AI provider...", "loading");
        const response = await fetch(apiUrl("includes/ai-presentation.php"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                sourceFormat: extensionOf(selectedFile.name).slice(1).toUpperCase(),
                content: content.blocks,
                imageCount: content.images.length
            })
        });
        let result;
        try {
            result = await response.json();
        } catch (error) {
            throw new Error("The AI service returned an unreadable response. Your original file is unchanged.");
        }
        if (!response.ok) throw new Error(result.message || "The AI service could not create this presentation.");
        if (!Array.isArray(result.slides) || !result.slides.length) {
            throw new Error("The AI service returned no slides. Your original file is unchanged.");
        }

        const PptxGenJS = await loadPptxGenJS();
        const presentation = new PptxGenJS();
        presentation.layout = "LAYOUT_WIDE";
        presentation.author = "Convertify AI";
        presentation.subject = "Editable AI-generated presentation";
        addAiSlides(presentation, result.slides);

        if (!sourceIsCovered(content.blocks, result.slides)) {
            addSourceAppendix(presentation, content.blocks);
        }
        content.pages.forEach(function (page, index) {
            const slide = presentation.addSlide();
            slide.addText("Original PDF page " + (index + 1), {
                x: 0.5, y: 0.15, w: 12.3, h: 0.35, fontFace: "Arial", fontSize: 14, bold: true, margin: 0
            });
            fitImage(slide, { bytes: page.bytes, width: page.width, height: page.height });
        });
        content.images.forEach(function (image, index) {
            const slide = presentation.addSlide();
            slide.addText("Original Word image " + (index + 1), {
                x: 0.5, y: 0.15, w: 12.3, h: 0.35, fontFace: "Arial", fontSize: 14, bold: true, margin: 0
            });
            fitImage(slide, image);
        });

        return presentation.write({ outputType: "blob" });
    }

    async function convert() {
        const tool = currentTool();
        if (!selectedFile || isProcessing || tool.unavailableMessage) return;
        isProcessing = true;
        updateButton();
        showStatus(
            tool.aiPresentation
                ? "Extracting document content for the configured hosted AI provider..."
                : tool.server
                ? "Sending your file to this Convertify server for local conversion..."
                : "Preparing your file. Your original file won’t be changed.",
            "loading"
        );
        try {
            let blob;
            let name;
            if (tool.aiPresentation) {
                blob = await convertWithAi();
                name = outputName("ai-presentation", "pptx");
            } else if (tool.server) {
                const result = await convertOnServer(toolSelect.value);
                blob = result.blob;
                name = result.name;
            } else {
                switch (toolSelect.value) {
                    case "pdf-word":
                        blob = await pdfPagesToWord();
                        name = outputName("converted", "docx");
                        break;
                    case "pdf-excel":
                        throw new Error(tool.unavailableMessage);
                    case "pdf-ppt":
                        blob = await pdfPagesToPowerPoint();
                        name = outputName("converted", "pptx");
                        break;
                    case "jpg-png":
                        blob = await imageConversion(selectedFile, "image/png");
                        name = outputName("converted", "png");
                        break;
                    case "png-jpg":
                        blob = await imageConversion(selectedFile, "image/jpeg");
                        name = outputName("converted", "jpg");
                        break;
                    case "edit-pdf":
                        blob = await editPdf();
                        name = outputName("edited", "pdf");
                        break;
                    default:
                        throw new Error("Choose a supported conversion tool and try again.");
                }
            }
            if (!blob || blob.size === 0) throw new Error("The conversion didn’t produce a file. Please try again.");
            downloadBlob(blob, name);
            showStatus("Done! Your original is untouched. Download the converted copy: " + name, "success");
        } catch (error) {
            console.error("Convertify conversion failed:", error);
            showStatus(error && error.message ? error.message : "Something went wrong while processing this file. Please try again.", "error");
        } finally {
            isProcessing = false;
            updateButton();
        }
    }

    document.getElementById("browseButton").addEventListener("click", function (event) {
        event.stopPropagation();
        fileInput.click();
    });

    dropzone.addEventListener("click", function (event) {
        if (event.target.closest(".browse-link")) return;
        fileInput.click();
    });

    dropzone.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInput.click();
        }
    });

    fileInput.addEventListener("change", function () {
        loadFile(fileInput.files && fileInput.files[0]);
        fileInput.value = "";
    });

    ["dragenter", "dragover"].forEach(function (eventName) {
        dropzone.addEventListener(eventName, function (event) {
            event.preventDefault();
            dropzone.classList.add("drag-active");
        });
    });

    ["dragleave", "drop"].forEach(function (eventName) {
        dropzone.addEventListener(eventName, function (event) {
            event.preventDefault();
            dropzone.classList.remove("drag-active");
        });
    });

    dropzone.addEventListener("drop", function (event) {
        loadFile(event.dataTransfer && event.dataTransfer.files[0]);
    });

    document.getElementById("removeFile").addEventListener("click", function () {
        selectedFile = null;
        pdfPageCount = 0;
        filePreview.hidden = true;
        dropzone.hidden = false;
        editorControls.hidden = true;
        annotationPage.innerHTML = '<option value="all">Every page</option>';
        clearStatus();
        updateButton();
    });

    toolSelect.addEventListener("change", updateTool);
    processButton.addEventListener("click", convert);

    document.querySelectorAll(".tool-card").forEach(function (card) {
        card.addEventListener("click", function () {
            toolSelect.value = card.dataset.tool;
            updateTool();
            document.getElementById("converter").scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });

    let activeFilter = "all";
    const searchInput = document.getElementById("toolSearch");
    const cards = Array.from(document.querySelectorAll(".tool-card"));

    function filterCards() {
        const query = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;
        cards.forEach(function (card) {
            const matchesFilter = activeFilter === "all" || card.dataset.category.split(" ").includes(activeFilter);
            const matchesSearch = !query || (card.dataset.search + " " + card.textContent).toLowerCase().includes(query);
            card.hidden = !matchesFilter || !matchesSearch;
            if (!card.hidden) visibleCount += 1;
        });
        document.getElementById("emptySearch").hidden = visibleCount > 0;
    }

    document.querySelectorAll(".filter-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
            activeFilter = chip.dataset.filter;
            document.querySelectorAll(".filter-chip").forEach(function (item) {
                item.classList.toggle("selected", item === chip);
            });
            filterCards();
        });
    });

    searchInput.addEventListener("input", filterCards);
    document.addEventListener("keydown", function (event) {
        if (event.key === "/" && !event.ctrlKey && !event.metaKey && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
            event.preventDefault();
            searchInput.focus();
        }
        if (event.key === "Escape" && document.activeElement === searchInput) {
            searchInput.value = "";
            filterCards();
            searchInput.blur();
        }
    });

    updateTool();
}());
