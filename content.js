/**
 * NDL PDF Renamer - Content Script
 * 
 * Implements strict Manual Input metadata extraction and Custom Filename Editing.
 * 
 * 1. Title/Author Parsing (Auto-extracted from Page/TOC)
 * 2. Bibliographic Info (Manually pasted & Parsed)
 * 3. Filename Generation (Auto or Manual Override)
 * 
 * Features:
 * - UI Panel for selection
 * - Manual Input Textarea for Citation
 * - Manual Input Textarea for Filename
 * - Clipboard Copy
 * - Robust Error Handling
 */

// --- Utility Functions ---

function sanitizeFilename(filename) {
    const invalidChars = {
        '\\': '＼',
        '/': '／',
        ':': '：',
        '*': '＊',
        '?': '？',
        '"': '”',
        '<': '＜',
        '>': '＞',
        '|': '｜'
    };
    return filename.replace(/[\\/:*?"<>|]/g, (c) => invalidChars[c] || c).trim();
}

function cleanText(text) {
    return text ? text.trim().replace(/[\r\n]+/g, ' ') : '';
}

function toHalfWidth(str) {
    // Converts full-width numbers to half-width
    return str.replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0));
}

// --- i18n (Language Detection & Strings) ---

const Lang = (() => {
    // Detect NDL site language from html lang attribute or URL
    const htmlLang = document.documentElement.lang || '';
    const isEn = htmlLang.startsWith('en') || window.location.href.includes('/en/');
    const lang = isEn ? 'en' : 'ja';

    const strings = {
        ja: {
            panelTitle: 'NDL Renamer',
            settings: '設定',
            imgSettings: '画像設定',
            minimize: 'パネルを最小化',
            panelSettings: 'パネルの外観設定（テーマ・透明度・ぼかし）',
            mode: 'モード:',
            dark: 'ダーク',
            light: 'ライト',
            themeTip: 'ダークモードとライトモードを切り替え',
            opacity: '透明度:',
            opacityTip: 'パネルの背景透明度を調整',
            blur: 'ぼかし:',
            blurTip: 'パネルの背景ぼかしを調整',
            manualLabel: '書誌情報（手動入力）',
            manualPlaceholder: '「転載時の表記例」を貼付',
            memoLabel: 'メモ',
            memoPlaceholder: 'メモ(コマ数等）',
            expand: '展開',
            presetSelect: '画像調整プリセットを選択',
            apply: '適用',
            applyTip: '保存した画像調整プリセットを現在の画像に適用します',
            article: '論文/記事',
            articleTip: '目次から論文・記事を選択',
            author: '著者',
            authorTip: '著者を選択（論文・記事と連動）',
            filename: '保存ファイル名 (手動編集可)',
            filenameSetting: 'フォーマット設定を開く',
            copy: 'コピー',
            copyTip: 'ファイル名をクリップボードにコピー',
            formatSetting: 'フォーマット設定',
            fmtPresetTip: 'フォーマットプリセットを選択',
            edit: '編集',
            editTip: '選択中のプリセット名を変更',
            del: '削除',
            delTip: '選択中のプリセットを削除',
            newFormat: '新規フォーマット',
            create: '作成',
            createFmtTip: '現在のフォーマットを新規プリセットとして保存',
            overwrite: '上書',
            overwriteFmtTip: '選択中のプリセットを現在のフォーマットで上書き保存',
            imageAdj: '画像調整',
            imgSettingTip: '画像調整プリセットの設定を開く',
            presetSetting: 'プリセット設定',
            imgPresetSelTip: '編集・削除するプリセットを選択',
            newPreset: '新規プリセット',
            imgOverwriteTip: '選択中のプリセットを現在の設定で上書き保存',
            debugLabel: 'Debug Info:',
            noPreset: '-- 未設定 --',
            noPresetInfo: '(プリセット未選択)',
            legendTitle: '凡例（使用可能な変数）:',
            authorVar: '著者名',
            titleVar: 'タイトル',
            creatorVar: '編著者',
            pubVar: '収録誌名',
            issueVar: '号数(巻号)',
            publisherVar: '出版社',
            yearVar: '出版年(数字)',
            monthVar: '出版月(数字)',
            pageVar: 'ページ数',
            urlVar: 'NDL URL',
            accessDateVar: '取得日',
            defaultFormat: '{author}「{title}」『{publication}』{issue}（{publisher}、{year}年、{page}）',
            unknownAuthor: '著者不明',
            unknownPublisher: '出版者不明',
            unknownYear: '出版年不明',
            untitled: '無題',
            // Differentiated settings labels
            appearance: '外観設定',
            format: '書式設定',
            // Toast messages
            fmtApplied: 'フォーマットを適用しました',
            fmtEmpty: 'フォーマットが空です',
            presetNameRequired: 'プリセット名を入力してください',
            fmtRequired: 'フォーマットを入力してください',
            presetExists: (name) => `その名前のプリセットは既に存在しています。「上書」を使用してください。`,
            presetSaved: (name) => `プリセット「${name}」を新規保存しました`,
            selectPresetToOverwrite: '上書きするプリセットを選択してください',
            presetOverwritten: (name) => `プリセット「${name}」を上書き保存しました`,
            selectPresetToRename: '名前変更するプリセットを選択してください',
            presetRenamed: (oldN, newN) => `「${oldN}」を「${newN}」に変更しました`,
            selectPresetToDelete: '削除するプリセットを選択してください',
            presetDeleted: (name) => `プリセット「${name}」を削除しました`,
            selectPresetToApply: '適用するプリセットを選択してください',
            imageAdjusted: '画像をプリセット通りに調整しました',
            copySuccess: (fn) => `コピー成功: ${fn}`,
            // Confirm dialogs
            confirmOverwrite: (name) => `「${name}」を現在のフォーマットで上書き保存しますか？`,
            confirmOverwriteFmt2: (name) => `プリセット「${name}」を現在のフォーマットで上書き保存しますか？`,
            confirmPresetExists: (name) => `プリセット「${name}」は既に存在します。上書きしますか？`,
            confirmDelete: (name) => `プリセット「${name}」を削除しますか？`,
            confirmImgOverwrite: (name) => `プリセット「${name}」は既に存在します。現在の画像調整で上書き保存しますか？`,
            confirmImgOverwrite2: (name) => `「${name}」を現在のプリセットで上書き保存しますか？`,
            imgPresetSaved: (name) => `プリセット「${name}」を保存しました`,
            imgPresetOverwritten: (name) => `「${name}」を上書き保存しました`,
            // Prompt
            promptRename: (name) => `プリセット「${name}」の新しい名前を入力してください。`,
            // Preset info labels
            infoRotate: '角度',
            infoSplit: '分割',
            infoBrightness: '明るさ',
            infoContrast: 'コントラスト',
            infoSharpness: 'シャープネス',
            infoGamma: 'ガンマ',
            // Format reset
            resetFmt: 'リセット',
            resetFmtTip: 'フォーマットを言語のデフォルトに戻す',
            fmtReset: 'フォーマットをデフォルトに戻しました',
            // Export/Import
            exportPresets: '出力',
            importPresets: '入力',
            exportTip: '全プリセットをJSONでエクスポート',
            importTip: 'JSONファイルからプリセットをインポート',
            exportSuccess: 'プリセットをエクスポートしました',
            importSuccess: (n) => `${n}件のプリセットをインポートしました`,
            importFailed: 'インポートに失敗しました',
            confirmImport: (n) => `${n}件のプリセットをインポートしますか？既存の同名プリセットは上書きされます。`
        },
        en: {
            panelTitle: 'NDL Renamer',
            settings: 'Settings',
            imgSettings: 'Image Settings',
            minimize: 'Minimize panel',
            panelSettings: 'Panel appearance (theme, opacity, blur)',
            mode: 'Mode:',
            dark: 'Dark',
            light: 'Light',
            themeTip: 'Switch between dark and light mode',
            opacity: 'Opacity:',
            opacityTip: 'Adjust panel background opacity',
            blur: 'Blur:',
            blurTip: 'Adjust panel background blur',
            manualLabel: 'Bibliographic Info (manual)',
            manualPlaceholder: 'Paste citation example here',
            memoLabel: 'Memo',
            memoPlaceholder: 'Memo (frame numbers, etc.)',
            expand: 'Expand',
            presetSelect: 'Select image preset',
            apply: 'Apply',
            applyTip: 'Apply saved image preset to current image',
            article: 'Article',
            articleTip: 'Select article from table of contents',
            author: 'Author',
            authorTip: 'Select author (linked with article)',
            filename: 'Filename (editable)',
            filenameSetting: 'Open format settings',
            copy: 'Copy',
            copyTip: 'Copy filename to clipboard',
            formatSetting: 'Format Settings',
            fmtPresetTip: 'Select format preset',
            edit: 'Edit',
            editTip: 'Rename selected preset',
            del: 'Delete',
            delTip: 'Delete selected preset',
            newFormat: 'New format',
            create: 'Create',
            createFmtTip: 'Save current format as new preset',
            overwrite: 'Overwrite',
            overwriteFmtTip: 'Overwrite selected preset with current format',
            imageAdj: 'Image Adjust',
            imgSettingTip: 'Open image preset settings',
            presetSetting: 'Preset Settings',
            imgPresetSelTip: 'Select preset to edit or delete',
            newPreset: 'New preset',
            imgOverwriteTip: 'Overwrite selected preset with current settings',
            debugLabel: 'Debug Info:',
            noPreset: '-- None --',
            noPresetInfo: '(No preset selected)',
            legendTitle: 'Variables:',
            authorVar: 'Author',
            titleVar: 'Title',
            creatorVar: 'Editor',
            pubVar: 'Publication',
            issueVar: 'Issue',
            publisherVar: 'Publisher',
            yearVar: 'Year',
            monthVar: 'Month',
            pageVar: 'Pages',
            urlVar: 'NDL URL',
            accessDateVar: 'Access date',
            defaultFormat: '{author}. "{title}." {publication} {issue} ({month} {year}): {page}.',
            unknownAuthor: 'Unknown Author',
            unknownPublisher: 'Unknown Publisher',
            unknownYear: 'Unknown Year',
            untitled: 'Untitled',
            // Differentiated settings labels
            appearance: 'Appearance Settings',
            format: 'Format Settings',
            // Toast messages
            fmtApplied: 'Format applied',
            fmtEmpty: 'Format is empty',
            presetNameRequired: 'Please enter a preset name',
            fmtRequired: 'Please enter a format',
            presetExists: (name) => `Preset "${name}" already exists. Use "Overwrite" instead.`,
            presetSaved: (name) => `Preset "${name}" saved`,
            selectPresetToOverwrite: 'Select a preset to overwrite',
            presetOverwritten: (name) => `Preset "${name}" overwritten`,
            selectPresetToRename: 'Select a preset to rename',
            presetRenamed: (oldN, newN) => `Renamed "${oldN}" to "${newN}"`,
            selectPresetToDelete: 'Select a preset to delete',
            presetDeleted: (name) => `Preset "${name}" deleted`,
            selectPresetToApply: 'Select a preset to apply',
            imageAdjusted: 'Image adjusted with preset',
            copySuccess: (fn) => `Copied: ${fn}`,
            // Confirm dialogs
            confirmOverwrite: (name) => `Overwrite "${name}" with current format?`,
            confirmOverwriteFmt2: (name) => `Overwrite preset "${name}" with current format?`,
            confirmPresetExists: (name) => `Preset "${name}" already exists. Overwrite?`,
            confirmDelete: (name) => `Delete preset "${name}"?`,
            confirmImgOverwrite: (name) => `Preset "${name}" already exists. Overwrite with current image settings?`,
            confirmImgOverwrite2: (name) => `Overwrite "${name}" with current settings?`,
            imgPresetSaved: (name) => `Preset "${name}" saved`,
            imgPresetOverwritten: (name) => `"${name}" overwritten`,
            // Prompt
            promptRename: (name) => `Enter a new name for preset "${name}".`,
            // Preset info labels
            infoRotate: 'Rotate',
            infoSplit: 'Split',
            infoBrightness: 'Brightness',
            infoContrast: 'Contrast',
            infoSharpness: 'Sharpness',
            infoGamma: 'Gamma',
            // Format reset
            resetFmt: 'Reset',
            resetFmtTip: 'Reset format to language default',
            fmtReset: 'Format reset to default',
            // Export/Import
            exportPresets: 'Export',
            importPresets: 'Import',
            exportTip: 'Export all presets as JSON',
            importTip: 'Import presets from JSON file',
            exportSuccess: 'Presets exported',
            importSuccess: (n) => `${n} preset(s) imported`,
            importFailed: 'Import failed',
            confirmImport: (n) => `Import ${n} preset(s)? Existing presets with the same name will be overwritten.`
        }
    };

    return {
        lang,
        isEn,
        t: (key, ...args) => {
            const val = strings[lang][key] || strings['ja'][key] || key;
            return typeof val === 'function' ? val(...args) : val;
        }
    };
})();

// --- Extraction Logic ---

const ExtractionLogic = {
    // Helper to convert full-width numbers and basic symbols to half-width
    normalizeNumberSymbols: function (str) {
        if (!str) return str;
        return str.replace(/[０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
            .replace(/[−－ー―]/g, '-')
            .replace(/，/g, ',');
    },

    parseManual: function (rawText) {
        if (!rawText) return null;
        // Normalize full-width numbers and hyphens before parsing
        const text = this.normalizeNumberSymbols(rawText).trim();
        if (!text) return null;

        const res = { publication: '', issue: '', publisher: '', year: '', editor: '' };

        // Pattern A: NDL Footer Style (Original Citation Format)
        // [Editor]『Publication』(Issue), Publisher, Year
        if (text.includes('『') && text.includes('』')) {
            const pubMatch = text.match(/『(.*?)』/);
            if (pubMatch) {
                res.publication = pubMatch[1].trim();

                // Editor
                let ed = text.substring(0, pubMatch.index).trim();
                // Clean common prefixes if user pasted raw footer
                ed = ed.replace(/^(転載時の表記例|書誌情報)[:：]?\s*/, '')
                    .replace(/国立国会図書館デジタルコレクション\s*/, '')
                    .replace(/\s+編$/, '編') // Remove space before trailing '編'
                    .trim();
                res.editor = ed;

                // Remainder
                let rem = text.substring(pubMatch.index + pubMatch[0].length);
                const sigIndex = rem.indexOf('国立国会図書館'); // In case pasted with signature
                if (sigIndex !== -1) rem = rem.substring(0, sigIndex);

                // Body: everything after 』, cleaned
                let body = rem;
                // Remove NDL signature and URL suffix
                body = body.replace(/\s*国立国会図書館.*$/, '');
                // Remove trailing period/whitespace
                body = body.replace(/[\s.。]+$/, '');

                // Split body into fields by comma (supports , and 、 and ，)
                // Body format: "Issue,Publisher,Year" e.g. "23(26),東京大学仏教青年会,1990-12"
                const fields = [];
                let current = '';
                for (let ci = 0; ci < body.length; ci++) {
                    const ch = body[ci];
                    if (ch === ',' || ch === '、' || ch === '\uFF0C') {
                        fields.push(current.trim());
                        current = '';
                    } else {
                        current += ch;
                    }
                }
                if (current.trim()) fields.push(current.trim());

                console.log('[NDL Renamer] parseManual fields:', JSON.stringify(fields));

                // Assign fields based on position:
                // Field 0 = Issue (volume/number) - kept exactly as-is
                // Field 1 = Publisher
                // Field 2+ = Year (first 4-digit number found)
                if (fields.length >= 1) {
                    res.issue = fields[0]; // Keep exactly as-is: "(38)", "23(26)", etc.
                }
                if (fields.length >= 2) {
                    res.publisher = fields[1];
                }
                // Search remaining fields for year
                for (let fi = 2; fi < fields.length; fi++) {
                    const yMatch = fields[fi].match(/(\d{4})[-年\./]?(\d{1,2})?/);
                    if (yMatch) {
                        res.year = yMatch[1];
                        if (yMatch[2]) res.month = yMatch[2].padStart(2, '0');
                        break;
                    }
                }
                // If no year found in fields[2+], check last field for year (2-field format)
                if (!res.year && fields.length >= 2) {
                    const yMatch = fields[fields.length - 1].match(/(\d{4})[-年\./]?(\d{1,2})?/);
                    if (yMatch) {
                        res.year = yMatch[1];
                        if (yMatch[2]) res.month = yMatch[2].padStart(2, '0');
                    }
                }
                return res;
            }
        }

        // Pattern B: Title Style (Title : Subtitle (Issue);Year)
        // Check if matches "String (Number)" pattern
        const titleMatch = text.match(/^(.*?)\s*[\(（](.+?)[\)）](?:[;；:](.*))?$/);
        if (titleMatch && text.length < 300 && text.indexOf('\n') === -1 && !text.includes('『')) {
            // Only strictly if it looks like the specific format
            // Logic: If it has (Issue), treat as such.
            res.publication = titleMatch[1].trim();
            res.issue = titleMatch[2].trim();
            if (titleMatch[3]) {
                const yMatch = titleMatch[3].match(/(\d{4})[-年\./]?(\d{1,2})?/);
                if (yMatch) {
                    res.year = yMatch[1];
                    if (yMatch[2]) res.month = yMatch[2].padStart(2, '0');
                }
            }
            return res;
        }

        // Pattern C: Label-Value (Multiline copy-paste from Bibliographic Table)
        if (text.includes('\n') || text.includes('\t')) {
            const lines = text.split(/[\r\n]+/);
            lines.forEach(line => {
                line = line.trim();
                if (!line) return;

                // Publication
                if (line.match(/^(掲載誌|掲載書誌|タイトル|Title)/i)) {
                    let val = line.replace(/^(掲載誌|掲載書誌|タイトル|Title)/i, '').trim();
                    val = val.replace(/^[:：\t\s]+/, '');
                    if (!res.publication) res.publication = val; // First match priority
                }
                // Publisher
                if (line.match(/^(出版者|発行者|Publisher)/i)) {
                    let val = line.replace(/^(出版者|発行者|Publisher)/i, '').trim();
                    val = val.replace(/^[:：\t\s]+/, '');
                    res.publisher = val;
                }
                // Year / Month
                if (line.match(/^(出版年月日|発行年月日|Date|Year|W3CDTF)/i)) {
                    let val = line.replace(/^(出版年月日|発行年月日|Date|Year|W3CDTF)/i, '').trim();
                    const yMatch = val.match(/(\d{4})[-年\./]?(\d{1,2})?/);
                    if (yMatch) {
                        res.year = yMatch[1];
                        if (yMatch[2]) res.month = yMatch[2].padStart(2, '0');
                    }
                }
                // Issue / Volume
                if (line.match(/^(巻次|部編|Volume|巻号)/i)) {
                    let val = line.replace(/^(巻次|部編|Volume|巻号)/i, '').trim();
                    val = val.replace(/^[:：\t\s]+/, '');
                    res.issue = val;
                }
                // Editor
                if (line.match(/^(編者|Editor)/i)) {
                    let val = line.replace(/^(編者|Editor)/i, '').trim();
                    val = val.replace(/^[:：\t\s]+/, '').replace(/\s+編$/, '編');
                    res.editor = val;
                }
            });
            if (res.publication || res.publisher || res.year) return res;
        }

        // Fallback: Treat whole text as Publication if short? 
        if (text.length < 100) {
            return { ...res, publication: text };
        }

        return null;
    },

    // Priority 2: Fallback Metadata (Only used for Title/Author if needed)
    getFallbackInfo: function () {
        const getVal = (labels) => {
            const headers = Array.from(document.querySelectorAll('dt, th, h3, h4, .label, div, span, td'));
            const panel = document.getElementById('ndl-renamer-panel');

            for (const h of headers) {
                if (h.closest('#ndl-renamer-panel')) continue;
                if (panel && h.contains(panel)) continue;
                if (h.closest('footer, #footer, .footer, .site-footer')) continue;
                if (h === document.body || h === document.documentElement) continue;

                if (!h.textContent) continue;
                if (labels.some(l => h.textContent.includes(l))) {
                    let sib = h.nextElementSibling;
                    if (sib && !['DT', 'TH'].includes(sib.tagName)) {
                        if (sib.closest('#ndl-renamer-panel')) continue;
                        if (panel && sib.contains(panel)) continue;
                        if (sib.closest('footer, #footer, .footer, .site-footer')) continue;

                        const val = cleanText(sib.textContent);
                        if (val.includes('NDL Renamer') || val.includes('保存ファイル名') || val.includes('ファイル名をコピー')) continue;
                        return val;
                    }
                }
            }
            return '';
        };

        // We only use this for fallback title/editor if TOC fails
        return {
            editor: getVal(['編者', 'Editor']),
            title: getVal(['タイトル', 'Title'])
        };
    },

    // Priority 3: TOC Parsing
    getTOCItems: function () {
        // NDL Vue SPA might use .side-panel-index-body or have '目次' in a tab.
        let container = document.querySelector('.side-panel-index-body, .toc-wrapper, #content-toc');

        if (!container) {
            const headers = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, div, span'));
            const tocHeader = headers.find(el => el.textContent.trim() === '目次' && !el.closest('#ndl-renamer-panel') && el.children.length === 0);
            if (tocHeader) {
                container = tocHeader.parentElement;
                // Go up until we find a container with substantial children (to escape tab buttons)
                let attempts = 0;
                while (container && container.children.length < 3 && attempts < 5) {
                    container = container.parentElement;
                    attempts++;
                }
            }
        }

        if (!container) return [];

        // In new NDL viewer, TOC items are often unclassed divs/spans direct children of .side-panel-index-body
        let items = Array.from(container.querySelectorAll('.toc-item, .list-item, li, .tree-node, .item-tree-index-title-text'));
        if (items.length < 2) {
            items = Array.from(container.children).filter(el =>
                el.textContent.trim().length > 5 && !['SCRIPT', 'STYLE'].includes(el.tagName)
            );
            // If the container has wrapper divs, we might need to dig one level deeper
            if (items.length === 1 && items[0].children.length > 2) {
                items = Array.from(items[0].children).filter(el =>
                    el.textContent.trim().length > 5 && !['SCRIPT', 'STYLE'].includes(el.tagName)
                );
            }
        }

        let currentGroupTitle = '';
        let groupHasPassedToc = {}; // Track if we've seen '目次' for a specific group

        // Do a first pass to figure out which groups actually HAVE a "目次". 
        // Some issues might not have one, and we don't want to hide all their articles.
        let groupsWithToc = new Set();
        items.forEach(item => {
            if (item.closest('#ndl-renamer-panel')) return;
            const isGroupHeader = !!item.querySelector('.closer-controller') || (item.parentElement && !!item.parentElement.querySelector('.closer-controller'));

            let text = '';
            if (item.querySelector('.title')) text = cleanText(item.querySelector('.title').textContent);
            else text = cleanText(item.innerText || item.textContent);

            if (isGroupHeader) {
                currentGroupTitle = text.trim();
            } else if (text.trim() === '目次' || text.trim() === '書誌名と目次') {
                groupsWithToc.add(currentGroupTitle);
            }
        });

        currentGroupTitle = ''; // Reset for second pass

        const result = items.map(item => {
            if (item.closest('#ndl-renamer-panel')) return null;

            const isGroupHeader = !!item.querySelector('.closer-controller') || (item.parentElement && !!item.parentElement.querySelector('.closer-controller'));

            let text = '';
            if (item.querySelector('.title')) {
                text = cleanText(item.querySelector('.title').textContent);
            } else {
                text = cleanText(item.innerText || item.textContent);
                if (text.length > 4 && text.length % 2 === 0) {
                    const half = text.length / 2;
                    if (text.substring(0, half) === text.substring(half)) {
                        text = text.substring(0, half);
                    }
                }
            }
            if (text.includes('NDL Renamer') || text.includes('保存ファイル名')) return null;

            const cleanT = text.trim();

            if (isGroupHeader) {
                currentGroupTitle = cleanT;
                // If this group requires passing '目次', initialize to false. Else true.
                groupHasPassedToc[currentGroupTitle] = groupsWithToc.has(currentGroupTitle) ? false : true;
                return null; // Don't include headers themselves as selectable articles
            }

            // If we hit a "目次" item, mark that we've passed it, but don't include it in drop down
            if (cleanT === '目次' || cleanT === '書誌名と目次') {
                groupHasPassedToc[currentGroupTitle] = true;
                return null;
            }

            // Exclude items before "目次" (like front covers, etc.) or raw JP2 images
            if (!groupHasPassedToc[currentGroupTitle] || cleanT.match(/^[0-9A-Za-z_-]+\.jp2$/i)) {
                return null;
            }

            // Skip container elements that contain multiple articles (concatenated text)
            // Detection: if text contains more than one "/pNN" or "/p.NN" pattern, it's a multi-article container
            const pagePatternCount = (text.match(/\/p\.?\d+/g) || []).length;
            if (pagePatternCount > 1) {
                return null;
            }

            let title = text;
            let authors = [];
            let page = '';

            const hasSlash = /\s*[\/／]\s*/.test(text);

            if (hasSlash) {
                const parts = text.split(/\s*[\/／]\s*/);
                title = parts[0];
                if (title.includes(' = ')) {
                    const eqParts = title.split(' = ');
                    title = (Lang.isEn && eqParts.length > 1) ? eqParts[eqParts.length - 1].trim() : eqParts[0].trim();
                }

                if (parts.length >= 2) {
                    const pageRegex = /^(?:p\.?\s*)?[\divx一二三四五六七八九十百千０-９]+(?:\s*[～~\-ー―]\s*[\divx一二三四五六七八九十百千０-９]+)?(?:\s*頁)?/i;
                    const isFullPage = (str) => /^(?:p\.?\s*)?[\divx一二三四五六七八九十百千０-９]+(?:\s*[～~\-ー―]\s*[\divx一二三四五六七八九十百千０-９]+)?(?:\s*頁)?$/i.test(str.trim());

                    // Scan all parts after title (index 1 and beyond)
                    for (let i = 1; i < parts.length; i++) {
                        let pText = parts[i].trim();
                        if (!pText) continue;

                        const pageMatch = pText.match(pageRegex);
                        const isStrongPage = /^(?:p\.?\s*[\divx一二三四五六七八九十百千０-９]+|[\divx一二三四五六七八九十百千０-９]+\s*[～~\-ー―]\s*[\divx一二三四五六七八九十百千０-９]+|[\d一二三四五六七八九十百千０-９]+\s*頁)$/i.test(pageMatch ? pageMatch[0].trim() : '');

                        if (!page && (isFullPage(pText) || (pageMatch && isStrongPage))) {
                            // Only take the first page match to avoid overwrite by concatenated text
                            page = pageMatch[0].trim();
                        } else if (authors.length === 0) {
                            // First non-page part is considered the author
                            authors = pText.split(/,|、/).map(a => a.trim());
                        }
                    }
                }
            } else if (text.includes('||')) {
                const parts = text.split('||');
                title = parts[0];
                if (parts[1]) Object.assign(authors, parts[1].split(/,|、|\|\|/).map(a => a.trim()));
            } else {
                const tEl = item.querySelector('.title, a, .item-tree-index-title-text');
                const aEl = item.querySelector('.creator, .author');
                // Check if the text itself matches title... pX format even without /
                const rawMatch = text.match(/^(.*?)\s+((?:p\.?\s*[\divx一二三四五六七八九十百千０-９]+|[\divx一二三四五六七八九十百千０-９]+\s*[～~\-ー―]\s*[\divx一二三四五六七八九十百千０-９]+|[\d一二三四五六七八九十百千０-９]+\s*頁|[\divx一二三四五六七八九十百千０-９]+))$/i);

                // Ensure it's not mistakenly capturing the end of a title if it contains numbers.
                const possibleTitle = rawMatch ? rawMatch[1] : '';
                const possiblePage = rawMatch ? rawMatch[2].trim() : '';

                if (rawMatch && !hasSlash && (possiblePage.toLowerCase().startsWith('p') || possiblePage.includes('頁') || possiblePage.includes('-') || possiblePage.includes('～') || possibleTitle.endsWith(' '))) {
                    title = possibleTitle;
                    page = possiblePage;
                } else {
                    if (tEl) title = cleanText(tEl.textContent);
                    if (aEl) authors = cleanText(aEl.textContent).split(/,|、/);
                }
            }

            // Ensure "p." is normalized to "p"
            if (page && page.startsWith('p.')) page = 'p' + page.substring(2).trim();

            return {
                title: title.trim(),
                authors: authors.filter(a => a && !a.match(/^p\d/)),
                page: page,
                group: currentGroupTitle,
                isActive: item.classList.contains('current') || item.classList.contains('active') || item.classList.contains('selected')
            };
        }).filter(i => i && i.title && !i.title.match(/^[0-9\s]+$/));

        // Deduplicate: if the same title appears multiple times in the same group, keep the first
        const seen = new Set();
        const deduped = result.filter(item => {
            const key = (item.group || '') + '|' + item.title;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        console.log('[NDL Renamer] getTOCItems: total=' + result.length + ', deduped=' + deduped.length);
        if (result.length !== deduped.length) {
            console.log('[NDL Renamer] Removed duplicates:', result.length - deduped.length);
        }

        return deduped;
    }
};

// --- State Management ---

const State = {
    metadata: {
        title: Lang.t('untitled'),
        authors: [Lang.t('unknownAuthor')],
        selectedAuthor: Lang.t('unknownAuthor'),
        editor: '',
        publication: '',
        publisher: Lang.t('unknownPublisher'),
        year: Lang.t('unknownYear'),
        month: '',
        volume: '',
        page: '',
        tocItems: [],
        selectedIndex: -1,
        fallbackFilename: '',
        manualCitation: '', // Stores user input
        debugCitation: '',
        customFilename: null, // Stores user manual edit for filename
        formatString: Lang.t('defaultFormat'), // User customizable format
        memo: '', // User memo (コマ数など)
        imagePresets: {}, // Store all named presets
        currentPresetId: '', // Last selected preset ID
        lastManualCrop: null // Remembers crop settings right before the user clicks 'Crop'
    },

    update: function () {
        // console.log("Updating State...");

        let m = this.metadata;

        // 1. Process Manual Citation (Priority for Bibliographic Info)
        if (m.manualCitation) {
            const parsed = ExtractionLogic.parseManual(m.manualCitation);
            if (parsed) {
                m.publication = parsed.publication;
                m.editor = parsed.editor;
                m.publisher = parsed.publisher || Lang.t('unknownPublisher');
                m.year = parsed.year || Lang.t('unknownYear');
                m.month = parsed.month || '';
                m.volume = parsed.issue;
                m.debugCitation = "抽出成功: " + JSON.stringify(parsed);
            } else {
                if (m.manualCitation.length < 50) m.publication = m.manualCitation;
                m.debugCitation = "抽出失敗 (Raw Use)";
            }
        } else {
            // Reset if empty
            m.publication = '';
            m.editor = '';
            m.publisher = '';
            m.year = '';
            m.month = '';
            m.volume = '';
            m.debugCitation = "手動入力待機中";

            // Skip expensive auto-extraction if manual input is empty
            m.tocItems = [];
            m.selectedIndex = -1;
            m.title = '';
            m.authors = [];
            m.selectedAuthor = '';
            m.page = '';
            UI.update();
            Background.sync();
            return;
        }

        // 2. TOC & Article Selection (For Title/Author)
        let toc = ExtractionLogic.getTOCItems();

        // Split publication name on '=' for bilingual entries (same logic as title)
        if (m.publication && m.publication.includes(' = ')) {
            const eqParts = m.publication.split(' = ');
            m.publication = (Lang.isEn && eqParts.length > 1) ? eqParts[eqParts.length - 1].trim() : eqParts[0].trim();
        }

        // Filter out TOC items that are literally just the publication title
        if (m.publication) {
            toc = toc.filter(item => {
                const isJustPublicationTitle = item.title.replace(/\s+/g, '') === m.publication.replace(/\s+/g, '');
                return !isJustPublicationTitle;
            });
        }

        // Filter TOC items to only show those matching the manually entered volume/year
        if (m.manualCitation && (m.volume || m.year)) {
            const volStr = (m.volume || '').trim();
            const cleanYear = m.year && m.year !== Lang.t('unknownYear') ? m.year : '';
            const cleanMonth = m.month ? parseInt(m.month, 10).toString() : '';

            // Extract all distinct numbers from the volume string for flexible matching
            const volNumbers = volStr.match(/\d+/g) || [];
            let volRegex = null;
            if (volNumbers.length > 0) {
                const patterns = volNumbers.map(num => `(?=.*(?:^|\\D)${num}(?:\\D|$))`);
                volRegex = new RegExp(patterns.join(''));
            }

            console.log('[NDL Renamer] TOC Filter: volStr=' + volStr + ', volNumbers=' + JSON.stringify(volNumbers) + ', volRegex=' + (volRegex ? volRegex.source : 'null') + ', cleanYear=' + cleanYear + ', cleanMonth=' + cleanMonth);
            console.log('[NDL Renamer] TOC items count before filter:', toc.length);

            // Debug: show unique groups
            const uniqueGroups = [...new Set(toc.map(i => i.group || ''))];
            console.log('[NDL Renamer] Unique groups in TOC:', JSON.stringify(uniqueGroups));

            const filteredToc = toc.filter(i => {
                const grp = (i.group || '');

                let matchesVol = false;
                if (volStr) {
                    if (volRegex && volRegex.test(grp)) {
                        matchesVol = true;
                    } else if (grp.includes(volStr)) {
                        matchesVol = true;
                    }
                }

                let matchesDate = false;
                if (cleanYear && cleanMonth) {
                    const dateRegex = new RegExp(cleanYear + '[-・\\./年]' + cleanMonth + '(?!\\d)');
                    matchesDate = dateRegex.test(grp);
                } else if (cleanYear) {
                    matchesDate = grp.includes(cleanYear);
                }

                return matchesVol || matchesDate;
            });

            console.log('[NDL Renamer] TOC items after filter:', filteredToc.length);

            // Only apply filter if it actually found matching groups
            if (filteredToc.length > 0) {
                toc = filteredToc;
            }
        }

        const isNewToc = toc.length !== m.tocItems.length || (toc.length > 0 && toc[0].title !== m.tocItems[0]?.title);
        if (isNewToc) {
            m.tocItems = toc;
            const activeIdx = toc.findIndex(i => i.isActive);
            m.selectedIndex = activeIdx >= 0 ? activeIdx : (toc.length > 0 ? 0 : -1);
        }

        // 3. Current Title/Author/Page (From Page/TOC)
        let validTocItemFound = false;
        if (m.selectedIndex >= 0 && m.selectedIndex < m.tocItems.length) {
            const item = m.tocItems[m.selectedIndex];

            m.title = item.title;
            m.page = item.page || '';
            if (m.title.includes(' = ')) {
                const eqParts = m.title.split(' = ');
                m.title = (Lang.isEn && eqParts.length > 1) ? eqParts[eqParts.length - 1].trim() : eqParts[0].trim();
            }

            if (item.authors.length > 0) m.authors = item.authors;
            else {
                // Try global fallback for authors
                const auths = [];
                const authLabels = Array.from(document.querySelectorAll('dt, th, .label'));
                const panel = document.getElementById('ndl-renamer-panel');
                authLabels.forEach(l => {
                    // Strict exclusions
                    if (l.closest('#ndl-renamer-panel')) return;
                    if (panel && l.contains(panel)) return;
                    if (l.closest('.site-footer, .footer-menu')) return;

                    if (l.textContent.includes('著者') || l.textContent.includes('Author')) {
                        if (l.nextElementSibling) {
                            const val = cleanText(l.nextElementSibling.textContent);
                            if (!val.includes('NDL Renamer')) auths.push(val);
                        }
                    }
                });
                if (auths.length > 0) m.authors = auths;
                else m.authors = [Lang.t('unknownAuthor')];
            }

            // Keep selectedAuthor if it's in the new list, otherwise pick first
            if (m.authors.length > 0 && !m.authors.includes(m.selectedAuthor)) {
                m.selectedAuthor = m.authors[0];
            }
            validTocItemFound = true;
        }

        // 4. Fallback (If TOC is empty, invalid, or just missing current index)
        if (!validTocItemFound) {
            // No valid TOC selected, use Page Title
            const fb = ExtractionLogic.getFallbackInfo();
            m.title = fb.title || Lang.t('untitled');
            if (m.title.includes(' = ')) {
                const eqParts = m.title.split(' = ');
                m.title = (Lang.isEn && eqParts.length > 1) ? eqParts[eqParts.length - 1].trim() : eqParts[0].trim();
            }
            m.page = '';

            const auths = [];
            const authLabels = Array.from(document.querySelectorAll('dt, th, .label'));
            const panel = document.getElementById('ndl-renamer-panel');
            authLabels.forEach(l => {
                if (l.closest('#ndl-renamer-panel')) return;
                if (panel && l.contains(panel)) return;
                if (l.closest('footer, #footer, .footer, .site-footer')) return;

                if (l.textContent.includes('著者') || l.textContent.includes('Author')) {
                    if (l.nextElementSibling) {
                        const val = cleanText(l.nextElementSibling.textContent);
                        if (!val.includes('NDL Renamer')) auths.push(val);
                    }
                }
            });
            if (auths.length > 0) m.authors = auths;
            else m.authors = [Lang.t('unknownAuthor')];
        }

        if (!m.authors.includes(m.selectedAuthor)) {
            m.selectedAuthor = m.authors[0];
        }

        UI.update();
        Background.sync();
    },

    getFilename: function () {
        const m = this.metadata;
        if (m.customFilename !== null) return sanitizeFilename(m.customFilename);

        if (m.fallbackFilename && m.title === Lang.t('untitled') && !m.publication && !m.manualCitation) return m.fallbackFilename;

        // Retrieve current date in YYYY-MM-DD
        const today = new Date();
        const accessDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        // Remove query params from url for clean citation
        const currentUrl = window.location.href.split('?')[0];

        let filename = m.formatString;

        // Setup replacements mapping
        const replacements = {
            '{author}': m.selectedAuthor || '',
            '{title}': m.title || '',
            '{creator}': m.editor || '',
            '{publication}': m.publication || '',
            '{issue}': m.volume || '',
            '{publisher}': m.publisher || Lang.t('unknownPublisher'),
            '{year}': m.year || Lang.t('unknownYear'),
            '{month}': m.month || '',
            '{page}': m.page || '',
            '{url}': currentUrl,
            '{access_date}': accessDate
        };

        // Prevent "出版年不明年" by removing the typical trailing "年" if year is unknown
        if (replacements['{year}'] === Lang.t('unknownYear')) {
            filename = filename.replace(/\{year\}年/g, '{year}');
        }

        // Pre-process: If a variable is empty, try to gracefully remove surrounding punctuation if it looks like it belongs to it.
        // E.g. if {creator} is empty, we don't want "「」" or "()" left behind if the format has those immediately around it.
        // A simple heuristic rule:
        if (!replacements['{creator}']) filename = filename.replace(/『\{creator\}』|「\{creator\}」|\(\{creator\}\)|（\{creator\}）|\{creator\}\s*/g, '');
        if (!replacements['{publication}']) filename = filename.replace(/『\{publication\}』|「\{publication\}」|\(\{publication\}\)|（\{publication\}）|\{publication\}\s*/g, '');
        if (!replacements['{issue}']) filename = filename.replace(/\s*\{issue\}\s*/g, '');
        if (!replacements['{publisher}'] && !replacements['{year}']) {
            filename = filename.replace(/（\{publisher\}[,、\s]*\{year\}(年?)）|\(\{publisher\}[,、\s]*\{year\}(年?)\)/g, '');
        } else if (!replacements['{publisher}']) {
            filename = filename.replace(/\{publisher\}[,、]/g, '');
        } else if (!replacements['{year}']) {
            filename = filename.replace(/[,、]\s*\{year\}(年?)/g, '');
        }

        if (!replacements['{page}']) {
            filename = filename.replace(/[,、]\s*\{page\}/g, '');
            filename = filename.replace(/\{page\}/g, '');
        }

        // Clean up stranded "年" or "-" explicitly around the variables BEFORE full text replacement
        if (!replacements['{year}']) filename = filename.replace(/\{year\}年/g, '');
        if (!replacements['{month}']) filename = filename.replace(/\{year\}-(\{month\})?/g, '{year}').replace(/-\{month\}/g, '');

        // Apply remaining replacements
        for (const [key, val] of Object.entries(replacements)) {
            filename = filename.replace(new RegExp(key, 'g'), val);
        }

        // Cleanup any leftover weird brackets like "（）" or "()" or "『』" or trailing commas
        filename = filename.replace(/（\s*）|\(\s*\)|『\s*』|「\s*」/g, '').replace(/[,、\s]+$/g, '').trim();

        return sanitizeFilename(filename + '.pdf');
    }
};

// --- UI Management ---
const INSTANCE_ID = Math.random().toString(36).substring(2);

const UI = {
    panelId: 'ndl-renamer-panel',
    x: 20, // Initial X
    y: 20, // Initial Y
    isMinimized: true,

    create: function () {
        const UI_VERSION = 'v7.0';

        // Remove stale panel from previous extension reloads, preserving live panels
        const existing = document.getElementById(this.panelId);
        if (existing) {
            if (existing.dataset.instanceId === INSTANCE_ID && existing.getAttribute('data-ui-version') === UI_VERSION) {
                return; // Valid live panel, do not recreate
            } else {
                existing.remove();
            }
        }

        // 1. Inject Styles once
        if (!document.getElementById('ndl-renamer-styles')) {
            const style = document.createElement('style');
            style.id = 'ndl-renamer-styles';
            style.textContent = `
                :root {
                  --ndl-bg: #383838;
                  --ndl-text: #FFFFFF;
                  --ndl-border: #555;
                  --ndl-header-bg: #383838;
                  --ndl-header-text: #FFFFFF;
                  --ndl-btn-bg: #FBFBFB;
                  --ndl-btn-text: #565656;
                  --ndl-btn-border: #888;
                  --ndl-memo-bg: #383838;
                  --ndl-memo-label: #ccc;
                  --ndl-input-bg: #5A5A5A;
                  --ndl-input-text: #FFFFFF;
                  --ndl-input-border: #666;
                  --ndl-panel-bg: #383838;
                  --ndl-panel-border: #555;
                  --ndl-file-color: #FFFFFF;
                  --ndl-file-border: #666;
                  --ndl-set-bg: #383838;
                  --ndl-set-border: #555;
                  --ndl-set-label: #ccc;
                  --ndl-primary-btn: #FBFBFB;
                  --ndl-primary-text: #565656;
                  --ndl-success-btn: #FBFBFB;
                  --ndl-link-color: #82D2FF;
                }
                #ndl-renamer-panel.ndl-light {
                  --ndl-bg: #FFFFFF;
                  --ndl-text: #000000;
                  --ndl-border: #C5C5C5;
                  --ndl-header-bg: #FFFFFF;
                  --ndl-header-text: #000000;
                  --ndl-memo-bg: #FFFFFF;
                  --ndl-memo-label: #333;
                  --ndl-input-bg: #FFFFFF;
                  --ndl-input-text: #000000;
                  --ndl-input-border: #C5C5C5;
                  --ndl-panel-bg: #FFFFFF;
                  --ndl-panel-border: #C5C5C5;
                  --ndl-file-color: #000000;
                  --ndl-file-border: #C5C5C5;
                  --ndl-set-bg: #F5F5F5;
                  --ndl-set-border: #C5C5C5;
                  --ndl-set-label: #333;
                  --ndl-link-color: #0066CC;
                }
                #ndl-renamer-panel.ndl-light *::placeholder {
                    color: #999 !important;
                }
                #ndl-renamer-panel {
                    font-family: sans-serif !important;
                }
                #ndl-renamer-panel * {
                    box-sizing: border-box;
                    font-family: sans-serif !important;
                }
                #ndl-renamer-panel select, #ndl-renamer-panel textarea, #ndl-renamer-panel input {
                    color: var(--ndl-input-text) !important;
                    background-color: var(--ndl-input-bg) !important;
                }
                #ndl-renamer-panel *::placeholder {
                    color: #D2D2D2 !important;
                    opacity: 1;
                }
                #ndl-renamer-panel button {
                    background: var(--ndl-btn-bg) !important;
                    color: var(--ndl-btn-text) !important;
                    border: 1px solid var(--ndl-btn-border) !important;
                    font-weight: bold !important;
                }
                #ndl-renamer-panel select option {
                    background: var(--ndl-input-bg);
                    color: var(--ndl-input-text);
                }
                #ndl-renamer-panel textarea::-webkit-scrollbar {
                  width: 8px;
                }
                #ndl-renamer-panel textarea::-webkit-scrollbar-thumb {
                  background-color: var(--ndl-border);
                  border-radius: 4px;
                }
                /* Tag text shadow to match background for readability */
                #ndl-renamer-panel .ndl-label, #ndl-renamer-panel label {
                    text-shadow: 1px 1px 0 var(--ndl-panel-bg), -1px -1px 0 var(--ndl-panel-bg), 1px -1px 0 var(--ndl-panel-bg), -1px 1px 0 var(--ndl-panel-bg);
                }
                /* Clickable text styling */
                #ndl-renamer-panel .ndl-link,
                #ndl-renamer-panel a,
                #ndl-renamer-panel [data-clickable] {
                    color: var(--ndl-link-color) !important;
                    text-decoration: none;
                    cursor: pointer;
                }
                #ndl-renamer-panel .ndl-link:hover,
                #ndl-renamer-panel a:hover,
                #ndl-renamer-panel [data-clickable]:hover {
                    text-decoration: underline;
                }
                #ndl-renamer-copy:hover {
                    opacity: 0.9;
                }
            `;
            document.head.appendChild(style);
        }

        const panel = document.createElement('div');
        panel.id = this.panelId;
        panel.setAttribute('data-ui-version', UI_VERSION);
        panel.dataset.instanceId = INSTANCE_ID;
        // Basic styles, position handled by JS
        panel.style.cssText = `
            position: fixed; top: ${this.y}px; left: ${this.x}px; z-index: 999999;
            background: var(--ndl-bg); border: 1px solid var(--ndl-border);
            border-radius: 8px; width: 220px; /* Default starting width for min */
            box-shadow: 0 2px 8px rgba(0,0,0,0.1); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 13px;
            color: var(--ndl-text); display: flex; flex-direction: column; overflow: hidden;
            backdrop-filter: blur(6px); resize: both; min-width: 160px; min-height: 48px;
        `;

        // Inner HTML: Header + Content Wrapper
        panel.innerHTML = `
            <div id="ndl-header" style="
                cursor: grab; padding: 10px 12px; background: var(--ndl-bg); border-bottom: 1px solid var(--ndl-border);
                display: flex; justify-content: space-between; align-items: center; user-select: none;
                position: sticky; top: 0; z-index: 10;
            ">
                <span id="ndl-header-title" style="font-weight: bold; color: var(--ndl-header-text); font-size: 14px;">${Lang.t('panelTitle')}</span>
                <div style="display: flex; gap: 6px; align-items: center;">
                    <span id="ndl-panel-settings-toggle" class="ndl-link" style="font-size:12px; cursor:pointer; padding:0;" title="${Lang.t('panelSettings')}">${Lang.t('appearance')}</span>
                    <button id="ndl-state-btn" style="
                        cursor: pointer; padding: 2px 8px; font-weight: bold; border: 1px solid var(--ndl-btn-border);
                        background: var(--ndl-btn-bg); color: var(--ndl-btn-text); border-radius: 4px; font-size: 12px;
                    " title="${Lang.t('minimize')}">－</button>
                </div>
            </div>

            <!-- Panel Appearance Settings (collapsible) -->
            <div id="ndl-panel-settings-area" style="display: none; padding: 8px 12px; background: transparent; border-bottom: 1px solid var(--ndl-border); font-size: 11px;">
                <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                    <label style="white-space:nowrap; color: var(--ndl-text);">${Lang.t('mode')}</label>
                    <select id="ndl-theme-select" title="${Lang.t('themeTip')}" style="font-size:11px; padding:2px 4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); color:var(--ndl-input-text); border-radius:3px;">
                        <option value="dark">${Lang.t('dark')}</option>
                        <option value="light">${Lang.t('light')}</option>
                    </select>
                </div>
                <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                    <label style="white-space:nowrap; color: var(--ndl-text);">${Lang.t('opacity')}</label>
                    <input id="ndl-opacity-slider" type="range" min="0" max="100" value="15" style="flex:1; height:14px;" title="${Lang.t('opacityTip')}">
                    <span id="ndl-opacity-val" style="color: var(--ndl-text); min-width: 30px;">15%</span>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                    <label style="white-space:nowrap; color: var(--ndl-text);">${Lang.t('blur')}</label>
                    <input id="ndl-blur-slider" type="range" min="0" max="20" value="6" style="flex:1; height:14px;" title="${Lang.t('blurTip')}">
                    <span id="ndl-blur-val" style="color: var(--ndl-text); min-width: 30px;">6px</span>
                </div>
            </div>

            <!-- Always Visible Manual Citation (Above memo) -->
            <div id="ndl-manual-area" style="padding: 4px 10px 2px 10px; background: var(--ndl-memo-bg); display: flex; gap: 6px; align-items: stretch; cursor: grab;">
                <div style="display: flex; flex-direction: column; flex: 1; gap: 2px;">
                    <label id="ndl-manual-label" style="font-size: 10px; color: var(--ndl-memo-label); display: none; user-select: none;">${Lang.t('manualLabel')}</label>
                    <textarea id="ndl-renamer-manual" placeholder="${Lang.t('manualPlaceholder')}" 
                        style="flex: 1; height: 26px; min-height: 26px; max-height: 26px; font-size: 12px; border: 1px solid var(--ndl-input-border); border-radius: 4px; padding: 4px; resize: none; background: var(--ndl-input-bg); color: var(--ndl-input-text); box-sizing: border-box;"
                    ></textarea>
                </div>
                <button id="ndl-expand-btn" style="
                    display: none; cursor: pointer; padding: 0; margin: 0; font-weight: bold; border: 1px solid var(--ndl-btn-border);
                    background: var(--ndl-btn-bg); color: var(--ndl-btn-text); border-radius: 4px; font-size: 14px; width: 26px; height: 26px; flex-shrink: 0; align-self: flex-end;
                " title="${Lang.t('expand')}">＋</button>
            </div>

            <!-- Always Visible Memo Area -->
            <div id="ndl-memo-area" style="padding: 2px 10px 4px 10px; background: var(--ndl-memo-bg); border-bottom: 1px solid var(--ndl-border); display: flex; gap: 6px; align-items: stretch;">
                <div style="display: flex; flex-direction: column; flex: 1; gap: 2px;">
                    <label id="ndl-memo-label" style="font-size: 10px; color: var(--ndl-memo-label); display: none; user-select: none;">${Lang.t('memoLabel')}</label>
                    <textarea id="ndl-memo-input" placeholder="${Lang.t('memoPlaceholder')}" style="flex: 1; min-height: 26px; font-size: 12px; background: var(--ndl-input-bg); border: 1px solid var(--ndl-input-border); resize: none; padding: 4px; border-radius: 4px; line-height: 16px;"></textarea>
                </div>
            </div>

            <!-- Image Preset Controls -->
            <div id="ndl-img-quick-area" style="padding: 4px 10px; background: transparent; border-bottom: 1px solid var(--ndl-border); display: flex; align-items: center; gap: 4px;">
                <select id="ndl-img-preset-select" title="${Lang.t('presetSelect')}" style="flex: 1; font-size:12px; padding:4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); border-radius:3px; color:var(--ndl-text); min-width:0;"></select>
                <button id="ndl-img-apply-btn" style="padding:4px 10px; font-size:12px; border-radius:4px; white-space:nowrap; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);" title="${Lang.t('applyTip')}">${Lang.t('apply')}</button>
            </div>

            <!-- Collapsible Content (Hidden when minimized) -->
            <div id="ndl-collapsible-content" style="display: flex; flex-direction: column;">
                
                <!-- Renamer Content -->
                <div id="ndl-max-content" style="padding: 12px; display: flex; flex-direction: column; gap: 10px; border-bottom: 1px solid var(--ndl-border);">
                
                    <!-- Article -->
                    <div id="ndl-ui-article" style="display: none;">
                        <label style="font-size:10px; display:block; margin-bottom:2px; color:var(--ndl-memo-label);">${Lang.t('article')}</label>
                        <select id="ndl-renamer-article" title="${Lang.t('articleTip')}" style="width: 100%; padding: 4px; border-radius: 4px; background: var(--ndl-input-bg); border: 1px solid var(--ndl-input-border);"></select>
                    </div>
                
                <!-- Author -->
                <div id="ndl-ui-author" style="display: none;">
                    <label style="font-size:10px; display:block; margin-bottom:2px; color:var(--ndl-memo-label);">${Lang.t('author')}</label>
                    <select id="ndl-renamer-author" title="${Lang.t('authorTip')}" style="width: 100%; padding: 4px; border-radius: 4px; background: var(--ndl-input-bg); border: 1px solid var(--ndl-input-border);"></select>
                </div>
                
                <div id="ndl-ui-filename-group" style="display: none;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom:2px;">
                        <label style="font-size:10px; color:var(--ndl-memo-label);">${Lang.t('filename')}</label>
                        <span id="ndl-settings-toggle" class="ndl-link" style="font-size:12px; cursor:pointer; padding:0;" title="${Lang.t('filenameSetting')}">${Lang.t('format')}</span>
                    </div>
                    <div style="display: flex; gap: 4px; align-items: stretch;">
                        <textarea id="ndl-renamer-filename" 
                            style="flex: 1; min-height: 30px; font-size: 12px; color: var(--ndl-file-color); background: var(--ndl-input-bg); font-weight: bold; border: 1px solid var(--ndl-file-border); border-radius: 4px; resize: vertical; padding: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;"
                        ></textarea>
                        <button id="ndl-renamer-copy" style="
                            padding: 4px 10px; font-weight: bold; background: var(--ndl-primary-btn); color: var(--ndl-primary-text); 
                            border: 1px solid var(--ndl-btn-border); border-radius: 4px; cursor: pointer; font-size: 12px; white-space: nowrap; align-self: stretch;
                        " title="${Lang.t('copyTip')}">${Lang.t('copy')}</button>
                    </div>
                </div>

                <!-- Settings Area -->
                <div id="ndl-settings-area" style="display: none; background: var(--ndl-set-bg); padding: 8px; border: 1px solid var(--ndl-set-border); border-radius: 4px; font-size: 12px;">
                    <label style="font-size:10px; display:block; margin-bottom:4px; color:var(--ndl-memo-label);">${Lang.t('formatSetting')}</label>
                    
                    <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                        <select id="ndl-fmt-preset-select2" title="${Lang.t('fmtPresetTip')}" style="flex:1; font-size:12px; padding:4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); border-radius:3px; color:var(--ndl-input-text);">
                            <option value="">${Lang.t('noPreset')}</option>
                        </select>
                        <button id="ndl-fmt-preset-rename" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);" title="${Lang.t('editTip')}">${Lang.t('edit')}</button>
                        <button id="ndl-fmt-preset-delete" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);" title="${Lang.t('delTip')}">${Lang.t('del')}</button>
                    </div>

                    <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                        <input id="ndl-fmt-preset-name" type="text" placeholder="${Lang.t('newFormat')}" style="flex:1; font-size:12px; padding:4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); border-radius:3px; color:var(--ndl-input-text); min-width:0;">
                        <button id="ndl-fmt-preset-save" title="${Lang.t('createFmtTip')}" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border); white-space:nowrap;">${Lang.t('create')}</button>
                        <button id="ndl-fmt-preset-overwrite" title="${Lang.t('overwriteFmtTip')}" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border); white-space:nowrap;">${Lang.t('overwrite')}</button>
                    </div>

                    <textarea id="ndl-format-input" style="width: 100%; height: 40px; font-size: 11px; border: 1px solid var(--ndl-input-border); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: var(--ndl-input-bg); color: var(--ndl-input-text); padding: 4px; border-radius: 4px;"></textarea>
                    <div style="display:flex; gap:4px; margin-top:4px;">
                        <button id="ndl-fmt-reset" title="${Lang.t('resetFmtTip')}" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);">${Lang.t('resetFmt')}</button>
                        <span style="flex:1;"></span>
                        <button id="ndl-preset-export" title="${Lang.t('exportTip')}" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);">${Lang.t('exportPresets')}</button>
                        <button id="ndl-preset-import" title="${Lang.t('importTip')}" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);">${Lang.t('importPresets')}</button>
                        <input type="file" id="ndl-preset-import-file" accept=".json" style="display:none;">
                    </div>
                    
                    <div style="margin-top:6px; font-size:10px; color:var(--ndl-set-label); background:var(--ndl-input-bg); border:1px solid var(--ndl-input-border); padding:6px; border-radius:4px;">
                        <strong style="display:block; margin-bottom:4px;">${Lang.t('legendTitle')}</strong>
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:4px;">
                            <div><code>{author}</code> ${Lang.t('authorVar')}</div>
                            <div><code>{title}</code> ${Lang.t('titleVar')}</div>
                            <div><code>{creator}</code> ${Lang.t('creatorVar')}</div>
                            <div><code>{publication}</code> ${Lang.t('pubVar')}</div>
                            <div><code>{issue}</code> ${Lang.t('issueVar')}</div>
                            <div><code>{publisher}</code> ${Lang.t('publisherVar')}</div>
                            <div><code>{year}</code> ${Lang.t('yearVar')}</div>
                            <div><code>{month}</code> ${Lang.t('monthVar')}</div>
                            <div><code>{page}</code> ${Lang.t('pageVar')}</div>
                            <div><code>{url}</code> ${Lang.t('urlVar')}</div>
                            <div><code>{access_date}</code> ${Lang.t('accessDateVar')}</div>
                        </div>
                    </div>

                    </div>
                    <!-- Buttons Removed -->
                </div>
                
                <!-- Preset Area -->
                <div id="ndl-preset-area" style="padding: 8px 12px; background: transparent; ">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom:4px;">
                        <label style="font-size:10px; color:var(--ndl-memo-label);">${Lang.t('imageAdj')}</label>
                        <span id="ndl-img-settings-toggle" class="ndl-link" style="font-size:12px; cursor:pointer; padding:0;" title="${Lang.t('imgSettingTip')}">${Lang.t('imgSettings')}</span>
                    </div>
                    <div id="ndl-img-settings-area" style="display: none; background: var(--ndl-set-bg); padding: 8px; border: 1px solid var(--ndl-set-border); border-radius: 4px; font-size: 12px; margin-top: 4px;">
                        <label style="font-size:10px; display:block; margin-bottom:4px; color:var(--ndl-memo-label);">${Lang.t('presetSetting')}</label>
                        <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                            <select id="ndl-img-preset-select2" title="${Lang.t('imgPresetSelTip')}" style="flex:1; font-size:12px; padding:4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); border-radius:3px; color:var(--ndl-input-text);">
                                <option value="">${Lang.t('noPreset')}</option>
                            </select>
                            <button id="ndl-img-preset-rename" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);" title="${Lang.t('editTip')}">${Lang.t('edit')}</button>
                            <button id="ndl-img-preset-delete" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border);" title="${Lang.t('delTip')}">${Lang.t('del')}</button>
                        </div>
                        <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                            <input type="text" id="ndl-img-preset-name" placeholder="${Lang.t('newPreset')}" style="flex:1; font-size:12px; padding:4px; border:1px solid var(--ndl-input-border); background:var(--ndl-input-bg); border-radius:3px; color:var(--ndl-input-text); min-width:0;">
                            <button id="ndl-img-save" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border); white-space:nowrap;">${Lang.t('create')}</button>
                            <button id="ndl-img-overwrite-btn" style="padding:4px 8px; font-size:12px; border-radius:4px; cursor:pointer; background:var(--ndl-btn-bg); color:var(--ndl-btn-text); border:1px solid var(--ndl-btn-border); white-space:nowrap;" title="${Lang.t('imgOverwriteTip')}">${Lang.t('overwrite')}</button>
                        </div>
                        <div id="ndl-img-preset-info" style="font-size:10px; color:var(--ndl-set-label); margin-bottom:4px;">${Lang.t('noPresetInfo')}</div>
                    </div>
                </div>
                <!-- Debug Area -->
                <div style="margin-top:8px; border-top:1px solid var(--ndl-border); padding-top:8px;">
                    <label style="font-size:10px; color:var(--ndl-memo-label);">Debug Info:</label>
                    <div id="ndl-debug-citation" style="font-size:10px; color:var(--ndl-set-label); max-height:40px; overflow-y:auto; word-break:break-all;"></div>
                </div>
            </div>
        `;

        document.body.appendChild(panel);

        // --- Prevent Keyboard Events Bubbling ---
        // NDL viewer listens to key events on document (like '-' for zoom out).
        // We stop them from bubbling up if the user is typing inside our panel (e.g. memo, manual citation, filename).
        panel.addEventListener('keydown', (e) => e.stopPropagation());
        panel.addEventListener('keyup', (e) => e.stopPropagation());
        panel.addEventListener('keypress', (e) => e.stopPropagation());

        // --- Drag Logic ---
        const header = panel.querySelector('#ndl-header');
        const memoArea = panel.querySelector('#ndl-memo-area');
        let isDragging = false;
        let startX, startY;

        const startDrag = (e) => {
            // Cancel drag if clicking on an interactive element
            const tag = e.target.tagName.toLowerCase();
            if (tag === 'button' || tag === 'textarea' || tag === 'input' || tag === 'select' || e.target.closest('button')) return;
            isDragging = true;
            startX = e.clientX - panel.offsetLeft;
            startY = e.clientY - panel.offsetTop;
            e.currentTarget.style.cursor = 'grabbing';
            e.preventDefault();
        };

        const manualDragArea = panel.querySelector('#ndl-manual-area');

        header.addEventListener('mousedown', startDrag);
        memoArea.addEventListener('mousedown', startDrag);
        if (manualDragArea) manualDragArea.addEventListener('mousedown', startDrag);

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            this.x = e.clientX - startX;
            this.y = e.clientY - startY;
            panel.style.left = this.x + 'px';
            panel.style.top = this.y + 'px';
        });

        let justDragged = false;

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                justDragged = true;
                header.style.cursor = 'grab';
                memoArea.style.cursor = 'grab';
                if (manualDragArea) manualDragArea.style.cursor = 'grab';
                // Prevent slideToLeft from firing right after drag ends
                setTimeout(() => { justDragged = false; }, 300);
            }
        });

        // --- Minimize Logic ---
        const stateBtn = panel.querySelector('#ndl-state-btn');
        const expandBtn = panel.querySelector('#ndl-expand-btn');
        const collapsibles = panel.querySelector('#ndl-collapsible-content');
        const manualArea = panel.querySelector('#ndl-manual-area');
        const imgQuickArea = panel.querySelector('#ndl-img-quick-area');
        const panelSettingsArea = panel.querySelector('#ndl-panel-settings-area');

        let savedMinW = '220px', savedMinH = 'auto';
        let savedMaxW = '320px', savedMaxH = '380px';

        let panelOpacity = 15;
        let panelBlur = 6;

        const applyPanelAppearance = () => {
            const isLight = panel.classList.contains('ndl-light');
            const rgb = isLight ? '255, 255, 255' : '56, 56, 56';
            panel.style.background = `rgba(${rgb}, ${panelOpacity / 100})`;
            panel.style.backdropFilter = `blur(${panelBlur}px)`;
        };

        const imgApplyBtn = panel.querySelector('#ndl-img-apply-btn');
        const imgPresetSelect = panel.querySelector('#ndl-img-preset-select');

        const updateDisplayState = () => {
            applyPanelAppearance();
            panel.style.border = '1px solid rgba(85, 85, 85, 0.3)';
            panel.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
            panel.style.overflowY = 'auto';
            if (manualArea) manualArea.style.background = 'transparent';
            memoArea.style.background = 'transparent';

            const presetArea = panel.querySelector('#ndl-preset-area');
            const memoInput = panel.querySelector('#ndl-memo-input');
            const manualInput = panel.querySelector('#ndl-renamer-manual');

            const manualLabel = panel.querySelector('#ndl-manual-label');
            const memoLabel = panel.querySelector('#ndl-memo-label');

            if (this.isMinimized) {
                collapsibles.style.display = 'none';
                header.style.display = 'none';
                expandBtn.style.display = 'block';
                memoArea.style.borderBottom = 'none';
                if (panelSettingsArea) panelSettingsArea.style.display = 'none';
                imgQuickArea.style.display = 'none';

                // Hide labels in minimized state
                if (manualLabel) manualLabel.style.display = 'none';
                if (memoLabel) memoLabel.style.display = 'none';

                // Hide settings toggle in header when minimized
                const panelSettingsToggle = panel.querySelector('#ndl-panel-settings-toggle');
                if (panelSettingsToggle) panelSettingsToggle.style.display = 'none';

                if (manualArea) {
                    manualArea.style.display = 'flex';
                    manualArea.style.padding = '4px 10px 2px 10px';
                    manualArea.style.cursor = 'grab';
                }

                if (memoInput) {
                    memoInput.style.height = '';
                    memoInput.style.minHeight = '26px';
                    memoInput.style.maxHeight = '';
                }
                memoArea.style.flex = '1';
                memoArea.style.padding = '2px 10px 4px 10px';
                memoArea.style.cursor = 'grab';

                panel.style.minWidth = '160px';
                panel.style.minHeight = '84px';

                panel.style.width = savedMinW;
                panel.style.height = savedMinH;
            } else {
                if (manualInput) {
                    manualInput.style.height = '';
                    manualInput.style.minHeight = '26px';
                    manualInput.style.maxHeight = '';
                }
                if (manualArea) {
                    manualArea.style.display = 'flex';
                    manualArea.style.padding = '4px 10px 2px 10px';
                    manualArea.style.cursor = '';
                }

                // Show labels in maximized state
                if (manualLabel) manualLabel.style.display = 'block';
                if (memoLabel) memoLabel.style.display = 'block';

                // Show settings toggle in header
                const panelSettingsToggle = panel.querySelector('#ndl-panel-settings-toggle');
                if (panelSettingsToggle) panelSettingsToggle.style.display = '';

                if (memoInput) {
                    memoInput.style.height = '';
                    memoInput.style.minHeight = '26px';
                    memoInput.style.maxHeight = '';
                }
                memoArea.style.flex = '';
                memoArea.style.padding = '2px 10px 4px 10px';
                memoArea.style.cursor = '';

                collapsibles.style.display = 'flex';
                header.style.display = 'flex';
                expandBtn.style.display = 'none';
                memoArea.style.borderBottom = '1px solid var(--ndl-border)';

                if (presetArea) {
                    const labelRow = presetArea.querySelector('div:first-child');
                    if (labelRow) labelRow.after(imgQuickArea);
                    imgQuickArea.style.display = 'flex';
                    imgQuickArea.style.marginBottom = '4px';
                    imgQuickArea.style.padding = '0';
                }

                panel.style.minWidth = '280px';
                panel.style.minHeight = '380px';

                panel.style.width = savedMaxW;
                panel.style.height = savedMaxH;
            }
        };

        const toggleMinimize = (e) => {
            e.stopPropagation();
            // Save state before switching
            if (this.isMinimized) {
                savedMinW = panel.style.width;
                savedMinH = panel.style.height;
            } else {
                savedMaxW = panel.style.width;
                savedMaxH = panel.style.height;
            }

            this.isMinimized = !this.isMinimized;
            updateDisplayState();
        };

        stateBtn.addEventListener('click', toggleMinimize);
        expandBtn.addEventListener('click', toggleMinimize);

        // Auto-minimize when double-clicking outside the panel; close settings first
        document.addEventListener('dblclick', (e) => {
            if (!this.isMinimized && !panel.contains(e.target)) {
                const settingsArea = document.getElementById('ndl-settings-area');
                const imgSettingsArea = document.getElementById('ndl-img-settings-area');
                const anySettingsOpen =
                    (panelSettingsArea && panelSettingsArea.style.display !== 'none') ||
                    (settingsArea && settingsArea.style.display !== 'none') ||
                    (imgSettingsArea && imgSettingsArea.style.display !== 'none');
                if (anySettingsOpen) {
                    if (panelSettingsArea) panelSettingsArea.style.display = 'none';
                    if (settingsArea) settingsArea.style.display = 'none';
                    if (imgSettingsArea) imgSettingsArea.style.display = 'none';
                    panel.style.height = 'auto';
                    return;
                }
                savedMaxW = panel.style.width;
                savedMaxH = panel.style.height;
                this.isMinimized = true;
                updateDisplayState();
                slideToLeft();
            }
        });

        let isHidden = false;
        let savedLeft = '';
        const slideToLeft = () => {
            if (!this.isMinimized) return;
            savedLeft = panel.style.left;
            const panelWidth = panel.offsetWidth;
            const visiblePart = 20;
            panel.style.transition = 'left 0.3s ease';
            panel.style.left = -(panelWidth - visiblePart) + 'px';
            isHidden = true;
        };
        const slideBack = () => {
            if (!isHidden) return;
            panel.style.transition = 'left 0.3s ease';
            panel.style.left = savedLeft || '10px';
            isHidden = false;
            setTimeout(() => { panel.style.transition = ''; }, 300);
        };

        panel.addEventListener('mouseenter', () => {
            if (isHidden) slideBack();
        });

        document.addEventListener('dblclick', (e) => {
            if (this.isMinimized && !isHidden && !panel.contains(e.target) && !justDragged) {
                slideToLeft();
            }
        });

        expandBtn.addEventListener('click', () => {
            if (isHidden) slideBack();
        }, true);

        // Panel Settings Toggle
        const panelSettingsToggle = panel.querySelector('#ndl-panel-settings-toggle');
        if (panelSettingsToggle && panelSettingsArea) {
            panelSettingsToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const isOpening = panelSettingsArea.style.display === 'none';
                panelSettingsArea.style.display = isOpening ? 'block' : 'none';
                if (isOpening) {
                    const sa = document.getElementById('ndl-settings-area');
                    const ia = document.getElementById('ndl-img-settings-area');
                    if (sa) sa.style.display = 'none';
                    if (ia) ia.style.display = 'none';
                    panel.style.height = 'auto';
                }
            });
        }

        // Opacity slider
        const opacitySlider = panel.querySelector('#ndl-opacity-slider');
        const opacityVal = panel.querySelector('#ndl-opacity-val');
        if (opacitySlider) {
            opacitySlider.addEventListener('input', (e) => {
                panelOpacity = parseInt(e.target.value);
                opacityVal.textContent = panelOpacity + '%';
                applyPanelAppearance();
                savePanelSettings();
            });
        }

        // Blur slider
        const blurSlider = panel.querySelector('#ndl-blur-slider');
        const blurVal = panel.querySelector('#ndl-blur-val');
        if (blurSlider) {
            blurSlider.addEventListener('input', (e) => {
                panelBlur = parseInt(e.target.value);
                blurVal.textContent = panelBlur + 'px';
                applyPanelAppearance();
                savePanelSettings();
            });
        }

        // Theme mode toggle
        const themeSelect = panel.querySelector('#ndl-theme-select');
        if (themeSelect) {
            themeSelect.addEventListener('change', (e) => {
                if (e.target.value === 'light') {
                    panel.classList.add('ndl-light');
                } else {
                    panel.classList.remove('ndl-light');
                }
                savePanelSettings();
                applyPanelAppearance();
            });
        }

        // Save panel settings to chrome.storage
        const savePanelSettings = () => {
            chrome.storage.local.set({
                ndl_panel_settings: {
                    opacity: panelOpacity,
                    blur: panelBlur,
                    theme: panel.classList.contains('ndl-light') ? 'light' : 'dark'
                }
            });
        };

        // Load panel settings from chrome.storage
        chrome.storage.local.get(['ndl_panel_settings'], (res) => {
            if (res.ndl_panel_settings) {
                const s = res.ndl_panel_settings;
                if (s.opacity !== undefined) {
                    panelOpacity = s.opacity;
                    if (opacitySlider) opacitySlider.value = panelOpacity;
                    if (opacityVal) opacityVal.textContent = panelOpacity + '%';
                }
                if (s.blur !== undefined) {
                    panelBlur = s.blur;
                    if (blurSlider) blurSlider.value = panelBlur;
                    if (blurVal) blurVal.textContent = panelBlur + 'px';
                }
                if (s.theme === 'light') {
                    panel.classList.add('ndl-light');
                    if (themeSelect) themeSelect.value = 'light';
                }
                applyPanelAppearance();
            }
        });

        // Initialize state
        updateDisplayState();

        // --- Bind Functional Events ---

        // 0. Memo Area (Local Storage without full state reset)
        const memoInput = document.getElementById('ndl-memo-input');
        chrome.storage.local.get(['ndl_memo_text'], (res) => {
            if (res.ndl_memo_text) {
                State.metadata.memo = res.ndl_memo_text;
                memoInput.value = res.ndl_memo_text;
            }
        });

        memoInput.addEventListener('input', (e) => {
            const txt = e.target.value;
            State.metadata.memo = txt;
            chrome.storage.local.set({ ndl_memo_text: txt });
        });

        // 1. Source Changes (Reset Custom Filename)
        const resetCustom = () => {
            State.metadata.customFilename = null;
            State.update();
        };

        document.getElementById('ndl-renamer-article').addEventListener('change', (e) => {
            State.metadata.selectedIndex = parseInt(e.target.value);
            resetCustom();
        });
        document.getElementById('ndl-renamer-author').addEventListener('change', (e) => {
            State.metadata.selectedAuthor = e.target.value;
            // Reverse linkage: find first TOC item containing this author and select it
            const selectedAuth = e.target.value;
            const tocItems = State.metadata.tocItems;
            if (tocItems.length > 0) {
                const matchIdx = tocItems.findIndex(item =>
                    item.authors && item.authors.includes(selectedAuth)
                );
                if (matchIdx >= 0 && matchIdx !== State.metadata.selectedIndex) {
                    State.metadata.selectedIndex = matchIdx;
                }
            }
            resetCustom();
        });
        document.getElementById('ndl-renamer-manual').addEventListener('input', (e) => {
            State.metadata.manualCitation = e.target.value;
            resetCustom();
        });

        // Auto-maximize when user starts typing in the manual citation field
        document.getElementById('ndl-renamer-manual').addEventListener('focus', () => {
            if (this.isMinimized) {
                savedMinW = panel.style.width;
                savedMinH = panel.style.height;
                this.isMinimized = false;
                updateDisplayState();
            }
        });

        // 2. Custom Filename Edit
        document.getElementById('ndl-renamer-filename').addEventListener('input', (e) => {
            State.metadata.customFilename = e.target.value;
            // No State.update() here to prevent cursor jumping or overwrite loop
        });

        // 3. Settings Area & Format Presets
        const defaultFormat = '{author}「{title}」『{publication}』{issue}（{publisher}、{year}年、{page}）';
        const settingsToggle = document.getElementById('ndl-settings-toggle');
        const settingsArea = document.getElementById('ndl-settings-area');
        const formatInput = document.getElementById('ndl-format-input');
        const fmtPresetSelect = document.getElementById('ndl-fmt-preset-select');
        const fmtPresetSelect2 = document.getElementById('ndl-fmt-preset-select2');
        const fmtApplyBtn = document.getElementById('ndl-fmt-apply-btn');
        const fmtPresetName = document.getElementById('ndl-fmt-preset-name');
        const fmtPresetSave = document.getElementById('ndl-fmt-preset-save');
        const fmtPresetOverwrite = document.getElementById('ndl-fmt-preset-overwrite');
        const fmtPresetDelete = document.getElementById('ndl-fmt-preset-delete');

        // Load saved format & presets
        let formatPresets = {}; // { name: formatString }

        const updateFmtPresetUI = () => {
            // Rebuild dropdown
            const noPresetLabel = Lang.t('noPreset');
            const optionsHTML = `<option value="">${noPresetLabel}</option>` +
                Object.keys(formatPresets).sort().map(name => `<option value="${name}">${name}</option>`).join('');
            if (fmtPresetSelect) fmtPresetSelect.innerHTML = optionsHTML;
            if (fmtPresetSelect2) fmtPresetSelect2.innerHTML = optionsHTML;
        };

        chrome.storage.sync.get(['ndl_format_string', 'ndl_format_presets'], (res) => {
            if (res.ndl_format_presets) {
                formatPresets = res.ndl_format_presets;
            }
            if (res.ndl_format_string) {
                // If saved format is the other language's default, switch to current language's default
                const jaDefault = '{author}「{title}」『{publication}』{issue}（{publisher}、{year}年、{page}）';
                const enDefault = '{author}. "{title}." {publication} {issue} ({month} {year}): {page}.';
                if (Lang.isEn && res.ndl_format_string === jaDefault) {
                    State.metadata.formatString = enDefault;
                    formatInput.value = enDefault;
                } else if (!Lang.isEn && res.ndl_format_string === enDefault) {
                    State.metadata.formatString = jaDefault;
                    formatInput.value = jaDefault;
                } else {
                    State.metadata.formatString = res.ndl_format_string;
                    formatInput.value = res.ndl_format_string;
                }
                State.update();
            } else {
                formatInput.value = State.metadata.formatString;
            }
            updateFmtPresetUI();
        });

        settingsToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const isOpening = settingsArea.style.display === 'none';
            settingsArea.style.display = isOpening ? 'block' : 'none';
            if (isOpening) {
                if (panelSettingsArea) panelSettingsArea.style.display = 'none';
                const ia = document.getElementById('ndl-img-settings-area');
                if (ia) ia.style.display = 'none';
                panel.style.height = 'auto';
            }
        });

        // Apply selected format preset
        if (fmtApplyBtn) {
            fmtApplyBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const name = fmtPresetSelect ? fmtPresetSelect.value : '';
                let newFormat = '';

                if (name && formatPresets[name]) {
                    newFormat = formatPresets[name];
                } else {
                    newFormat = formatInput.value.trim();
                }

                if (newFormat) {
                    chrome.storage.sync.set({ ndl_format_string: newFormat }, () => {
                        State.metadata.formatString = newFormat;
                        State.metadata.customFilename = null;
                        State.update();
                        this.toast(Lang.t('fmtApplied'), true);
                    });
                } else {
                    this.toast(Lang.t('fmtEmpty'), false);
                }
            });
        }

        // Select a preset from dropdown → load its format into the textarea and apply
        if (fmtPresetSelect) {
            fmtPresetSelect.addEventListener('change', (e) => {
                const name = e.target.value;
                if (fmtPresetSelect2) fmtPresetSelect2.value = name;
                if (name && formatPresets[name]) {
                    State.metadata.formatString = formatPresets[name];
                    chrome.storage.sync.set({ ndl_format_string: formatPresets[name] });
                }
            });
        }

        if (fmtPresetSelect2) {
            fmtPresetSelect2.addEventListener('change', (e) => {
                const name = e.target.value;
                if (fmtPresetSelect) fmtPresetSelect.value = name;
                if (name && formatPresets[name]) {
                    State.metadata.formatString = formatPresets[name];
                    chrome.storage.sync.set({ ndl_format_string: formatPresets[name] });
                    formatInput.value = formatPresets[name];
                }
            });
        }

        // Save current format as a completely new preset
        if (fmtPresetSave) {
            fmtPresetSave.addEventListener('click', (e) => {
                e.preventDefault();
                const name = fmtPresetName.value.trim();
                const fmt = formatInput.value.trim();
                if (!name) {
                    this.toast(Lang.t('presetNameRequired'), false);
                    return;
                }
                if (!fmt) {
                    this.toast('フォーマットを入力してください', false);
                    return;
                }
                if (formatPresets[name]) {
                    this.toast(Lang.t('presetExists', name), false);
                    return;
                }
                formatPresets[name] = fmt;
                chrome.storage.sync.set({ ndl_format_presets: formatPresets, ndl_format_string: fmt }, () => {
                    State.metadata.formatString = fmt;
                    State.metadata.customFilename = null;
                    State.update();
                    updateFmtPresetUI();
                    fmtPresetSelect.value = name;
                    if (fmtPresetSelect2) fmtPresetSelect2.value = name;
                    fmtPresetName.value = '';
                    this.toast(Lang.t('presetSaved', name), true);
                });
            });
        }

        // Overwrite selected format preset
        if (fmtPresetOverwrite) {
            fmtPresetOverwrite.addEventListener('click', (e) => {
                e.preventDefault();
                const name = fmtPresetSelect2 ? fmtPresetSelect2.value : '';
                const fmt = formatInput.value.trim();
                if (!name) {
                    this.toast(Lang.t('selectPresetToOverwrite'), false);
                    return;
                }
                if (!fmt) {
                    this.toast(Lang.t('fmtRequired'), false);
                    return;
                }
                if (!confirm(Lang.t('confirmOverwrite', name))) {
                    return;
                }
                formatPresets[name] = fmt;
                chrome.storage.sync.set({ ndl_format_presets: formatPresets, ndl_format_string: fmt }, () => {
                    State.metadata.formatString = fmt;
                    State.metadata.customFilename = null;
                    State.update();
                    updateFmtPresetUI();
                    fmtPresetSelect.value = name;
                    if (fmtPresetSelect2) fmtPresetSelect2.value = name;
                    this.toast(Lang.t('presetOverwritten', name), true);
                });
            });
        }

        // Overwrite selected format preset
        if (fmtPresetOverwrite) {
            fmtPresetOverwrite.addEventListener('click', (e) => {
                e.preventDefault();
                const name = fmtPresetSelect2 ? fmtPresetSelect2.value : '';
                const fmt = formatInput.value.trim();
                if (!name) {
                    this.toast(Lang.t('selectPresetToOverwrite'), false);
                    return;
                }
                if (!fmt) {
                    this.toast(Lang.t('fmtRequired'), false);
                    return;
                }
                if (!confirm(Lang.t('confirmOverwriteFmt2', name))) {
                    return;
                }
                formatPresets[name] = fmt;
                chrome.storage.sync.set({ ndl_format_presets: formatPresets, ndl_format_string: fmt }, () => {
                    State.metadata.formatString = fmt;
                    State.metadata.customFilename = null;
                    State.update();
                    updateFmtPresetUI();
                    fmtPresetSelect.value = name;
                    if (fmtPresetSelect2) fmtPresetSelect2.value = name;
                    this.toast(Lang.t('presetOverwritten', name), true);
                });
            });
        }

        // Rename selected format preset
        const fmtPresetRename = document.getElementById('ndl-fmt-preset-rename');
        fmtPresetRename.addEventListener('click', (e) => {
            e.preventDefault();
            const oldName = fmtPresetSelect2 ? fmtPresetSelect2.value : fmtPresetSelect.value;
            if (!oldName) {
                this.toast(Lang.t('selectPresetToRename'), false);
                return;
            }
            const newName = prompt(Lang.t('promptRename', oldName), oldName);
            if (!newName || newName === oldName) return;
            if (formatPresets[newName]) {
                if (!confirm(Lang.t('confirmPresetExists', newName))) {
                    return;
                }
            }
            formatPresets[newName] = formatPresets[oldName];
            delete formatPresets[oldName];
            chrome.storage.sync.set({ ndl_format_presets: formatPresets }, () => {
                updateFmtPresetUI();
                fmtPresetSelect.value = newName;
                if (fmtPresetSelect2) fmtPresetSelect2.value = newName;
                this.toast(Lang.t('presetRenamed', oldName, newName), true);
            });
        });

        // Delete selected preset
        fmtPresetDelete.addEventListener('click', (e) => {
            e.preventDefault();
            const name = fmtPresetSelect2 ? fmtPresetSelect2.value : fmtPresetSelect.value;
            if (!name) {
                this.toast(Lang.t('selectPresetToDelete'), false);
                return;
            }
            if (!confirm(Lang.t('confirmDelete', name))) return;
            delete formatPresets[name];
            chrome.storage.sync.set({ ndl_format_presets: formatPresets }, () => {
                updateFmtPresetUI();
                this.toast(Lang.t('presetDeleted', name), true);
            });
        });

        // 5. Format Reset Button
        const fmtResetBtn = document.getElementById('ndl-fmt-reset');
        if (fmtResetBtn) {
            fmtResetBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const defaultFmt = Lang.t('defaultFormat');
                formatInput.value = defaultFmt;
                State.metadata.formatString = defaultFmt;
                State.metadata.customFilename = null;
                chrome.storage.sync.set({ ndl_format_string: defaultFmt }, () => {
                    State.update();
                    this.toast(Lang.t('fmtReset'), true);
                });
            });
        }

        // 6. Preset Export/Import
        const exportBtn = document.getElementById('ndl-preset-export');
        const importBtn = document.getElementById('ndl-preset-import');
        const importFile = document.getElementById('ndl-preset-import-file');
        if (exportBtn) {
            exportBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const data = {
                    formatPresets: formatPresets,
                    imagePresets: State.metadata.imagePresets || {}
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'ndl_renamer_presets.json';
                a.click();
                URL.revokeObjectURL(url);
                this.toast(Lang.t('exportSuccess'), true);
            });
        }
        if (importBtn && importFile) {
            importBtn.addEventListener('click', (e) => {
                e.preventDefault();
                importFile.click();
            });
            importFile.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    try {
                        const data = JSON.parse(ev.target.result);
                        let count = 0;
                        if (data.formatPresets) count += Object.keys(data.formatPresets).length;
                        if (data.imagePresets) count += Object.keys(data.imagePresets).length;
                        if (!confirm(Lang.t('confirmImport', count))) return;
                        if (data.formatPresets) {
                            Object.assign(formatPresets, data.formatPresets);
                            chrome.storage.sync.set({ ndl_format_presets: formatPresets });
                            updateFmtPresetUI();
                        }
                        if (data.imagePresets) {
                            Object.assign(State.metadata.imagePresets, data.imagePresets);
                            chrome.storage.sync.set({ ndl_image_presets: State.metadata.imagePresets });
                            updatePresetUI();
                        }
                        this.toast(Lang.t('importSuccess', count), true);
                    } catch (err) {
                        this.toast(Lang.t('importFailed'), false);
                    }
                };
                reader.readAsText(file);
                importFile.value = '';
            });
        }

        // 7. Image Settings UI & Logic
        const imgSelect = document.getElementById('ndl-img-preset-select');
        const imgSelect2 = document.getElementById('ndl-img-preset-select2');
        const imgInfo = document.getElementById('ndl-img-preset-info');
        const imgRename = document.getElementById('ndl-img-preset-rename');
        const imgDelete = document.getElementById('ndl-img-preset-delete');
        const imgName = document.getElementById('ndl-img-preset-name');
        const imgSave = document.getElementById('ndl-img-save');
        // imgApplyBtn already declared above in minimize logic
        const imgSettingsToggle = document.getElementById('ndl-img-settings-toggle');
        const imgSettingsArea = document.getElementById('ndl-img-settings-area');

        // Settings toggle
        imgSettingsToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const isOpening = imgSettingsArea.style.display === 'none';
            imgSettingsArea.style.display = isOpening ? 'block' : 'none';
            if (isOpening) {
                if (panelSettingsArea) panelSettingsArea.style.display = 'none';
                const sa = document.getElementById('ndl-settings-area');
                if (sa) sa.style.display = 'none';
                panel.style.height = 'auto';
            }
        });

        const updatePresetUI = () => {
            // Rebuild main dropdown
            imgSelect.innerHTML = `<option value="">${Lang.t('noPreset')}</option>`;
            // Rebuild settings dropdown
            imgSelect2.innerHTML = `<option value="">${Lang.t('noPreset')}</option>`;
            const keys = Object.keys(State.metadata.imagePresets || {});
            keys.forEach(k => {
                const opt1 = document.createElement('option');
                opt1.value = k; opt1.textContent = k;
                imgSelect.appendChild(opt1);
                const opt2 = document.createElement('option');
                opt2.value = k; opt2.textContent = k;
                imgSelect2.appendChild(opt2);
            });

            if (State.metadata.currentPresetId && State.metadata.imagePresets[State.metadata.currentPresetId]) {
                imgSelect.value = State.metadata.currentPresetId;
                imgSelect2.value = State.metadata.currentPresetId;
                const p = State.metadata.imagePresets[State.metadata.currentPresetId];
                let info = `${Lang.t('infoRotate')}:${p.rotate || 0}°, ${Lang.t('infoSplit')}:${p.splitX || 1}x${p.splitY || 1}, ${Lang.t('infoBrightness')}:${p.brightness || 0}, ${Lang.t('infoContrast')}:${p.contrast || 0}, ${Lang.t('infoSharpness')}:${p.sharpness || 0}, ${Lang.t('infoGamma')}:${p.gamma || 1}`;
                if (p.autoMargin) info += `, Auto-margin`;
                if (p.grayscale) info += `, Grayscale`;
                imgInfo.textContent = info;
                imgInfo.title = info;
            } else {
                imgSelect.value = '';
                imgSelect2.value = '';
                imgInfo.textContent = Lang.t('noPresetInfo');
                imgInfo.title = '';
            }
        };

        // Load immediately upon UI creation
        updatePresetUI();

        // Main dropdown change → sync settings dropdown
        imgSelect.addEventListener('change', (e) => {
            State.metadata.currentPresetId = e.target.value;
            chrome.storage.sync.set({ ndl_last_preset: e.target.value });
            updatePresetUI();
        });

        // Settings dropdown change → sync main dropdown
        imgSelect2.addEventListener('change', (e) => {
            State.metadata.currentPresetId = e.target.value;
            chrome.storage.sync.set({ ndl_last_preset: e.target.value });
            updatePresetUI();
        });

        imgRename.addEventListener('click', (e) => {
            e.preventDefault();
            const id = imgSelect2.value;
            if (!id) {
                this.toast(Lang.t('selectPresetToRename'), false);
                return;
            }
            const newName = prompt(Lang.t('promptRename', id), id);
            if (!newName || newName === id) return;
            if (State.metadata.imagePresets[newName]) {
                if (!confirm(Lang.t('confirmPresetExists', newName))) {
                    return;
                }
            }
            State.metadata.imagePresets[newName] = State.metadata.imagePresets[id];
            delete State.metadata.imagePresets[id];
            State.metadata.currentPresetId = newName;
            chrome.storage.sync.set({
                ndl_image_presets: State.metadata.imagePresets,
                ndl_last_preset: newName
            }, () => {
                updatePresetUI();
                this.toast(Lang.t('presetRenamed', id, newName), true);
            });
        });

        imgDelete.addEventListener('click', (e) => {
            e.preventDefault();
            const id = imgSelect2.value;
            if (!id) {
                this.toast(Lang.t('selectPresetToDelete'), false);
                return;
            }
            if (!confirm(Lang.t('confirmDelete', id))) return;
            delete State.metadata.imagePresets[id];
            State.metadata.currentPresetId = '';
            chrome.storage.sync.set({
                ndl_image_presets: State.metadata.imagePresets,
                ndl_last_preset: ''
            }, () => {
                updatePresetUI();
                this.toast(Lang.t('presetDeleted', id), true);
            });
        });

        imgSave.addEventListener('click', (e) => {
            e.preventDefault();
            const name = imgName.value.trim();
            if (!name) {
                alert(Lang.t('presetNameRequired'));
                return;
            }

            if (State.metadata.imagePresets[name]) {
                if (!confirm(Lang.t('confirmImgOverwrite', name))) {
                    return;
                }
            }

            // Read from DOM
            const getVal = (sel) => { const el = document.querySelector(sel); return el ? el.value : ''; };
            const getToggle = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return false;
                const inner = el.tagName.toLowerCase() === 'input' ? el : el.querySelector('input');
                return el.classList.contains('toggle-on') || el.classList.contains('v-input--is-label-active') || el.getAttribute('aria-checked') === 'true' || (inner && inner.checked);
            };

            const preset = {
                rotate: getVal('#degree-input-area'),
                splitX: getVal('#division-size-input-X'),
                splitY: getVal('#division-size-input-Y'),
                brightness: getVal('#brightness-input-area'),
                contrast: getVal('#contrast-input-area'),
                sharpness: getVal('#sharpness-input-area'),
                gamma: getVal('#gamma-input-area'),
                autoMargin: getToggle('#auto-clip-toggle-switch'),
                grayscale: getToggle('#grayscale-toggle-switch input, #grayscale-toggle-switch')
            };

            State.metadata.imagePresets[name] = preset;
            State.metadata.currentPresetId = name;
            chrome.storage.sync.set({
                ndl_image_presets: State.metadata.imagePresets,
                ndl_last_preset: name
            }, () => {
                imgName.value = '';
                updatePresetUI();
                this.toast(Lang.t('imgPresetSaved', name), true);
            });
        });

        // Overwrite button: save current settings to selected preset
        const imgOverwriteBtn = document.getElementById('ndl-img-overwrite-btn');
        if (imgOverwriteBtn) {
            imgOverwriteBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const id = imgSelect.value;
                if (!id) {
                    this.toast(Lang.t('selectPresetToOverwrite'), false);
                    return;
                }

                const getVal = (sel) => { const el = document.querySelector(sel); return el ? el.value : ''; };
                const getToggle = (sel) => {
                    const el = document.querySelector(sel);
                    if (!el) return false;
                    const inner = el.tagName.toLowerCase() === 'input' ? el : el.querySelector('input');
                    return el.classList.contains('toggle-on') || el.classList.contains('v-input--is-label-active') || el.getAttribute('aria-checked') === 'true' || (inner && inner.checked);
                };

                const preset = {
                    rotate: getVal('#degree-input-area'),
                    splitX: getVal('#division-size-input-X'),
                    splitY: getVal('#division-size-input-Y'),
                    brightness: getVal('#brightness-input-area'),
                    contrast: getVal('#contrast-input-area'),
                    sharpness: getVal('#sharpness-input-area'),
                    gamma: getVal('#gamma-input-area'),
                    autoMargin: getToggle('#auto-clip-toggle-switch'),
                    grayscale: getToggle('#grayscale-toggle-switch input, #grayscale-toggle-switch')
                };

                if (!confirm(Lang.t('confirmImgOverwrite2', id))) return;

                State.metadata.imagePresets[id] = preset;
                chrome.storage.sync.set({
                    ndl_image_presets: State.metadata.imagePresets
                }, () => {
                    updatePresetUI();
                    this.toast(Lang.t('imgPresetOverwritten', id), true);
                });
            });
        }

        imgApplyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (!State.metadata.currentPresetId || !State.metadata.imagePresets[State.metadata.currentPresetId]) {
                alert(Lang.t('selectPresetToApply'));
                return;
            }
            this.applyImageSettings(State.metadata.imagePresets[State.metadata.currentPresetId]);
        });
    },

    applyImageSettings: function (s) {
        // Ensure the processing tab is open to instantiate DOM nodes if needed
        const procTab = document.querySelector('#addon-view-processing');
        if (procTab && !procTab.classList.contains('active')) {
            procTab.click();
        }

        setTimeout(() => {
            const setVal = (sel, val) => {
                if (val === undefined || val === '') return;
                const el = document.querySelector(sel);
                if (el) {
                    const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
                    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

                    if (nativeSetter) {
                        nativeSetter.call(el, val);
                    } else {
                        el.value = val;
                    }

                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));

                    if (el.tagName === 'INPUT') {
                        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
                        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
                        el.dispatchEvent(new Event('blur', { bubbles: true }));
                    }
                }
            };

            // Rotate, Split, Color
            setVal('#degree-input-area', s.rotate);
            setVal('#division-size-input-X', s.splitX);
            setVal('#division-size-input-Y', s.splitY);

            setVal('#brightness-input-range', s.brightness); setVal('#brightness-input-area', s.brightness);
            setVal('#contrast-input-range', s.contrast); setVal('#contrast-input-area', s.contrast);
            setVal('#sharpness-input-range', s.sharpness); setVal('#sharpness-input-area', s.sharpness);
            setVal('#gamma-input-range', s.gamma); setVal('#gamma-input-area', s.gamma);

            // Viewer Mode based on splitX
            const vMode = document.querySelector('#image-viewer-toolbar-viewer-mode');
            if (vMode) {
                const targetMode = parseInt(s.splitX) > 1 ? '2' : '1';
                if (vMode.value !== targetMode) {
                    vMode.value = targetMode;
                    vMode.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }

            // Grayscale Target State
            const gsSwitch = document.querySelector('#grayscale-toggle-switch input, #grayscale-toggle-switch');
            if (gsSwitch) {
                const inner = gsSwitch.tagName.toLowerCase() === 'input' ? gsSwitch : gsSwitch.querySelector('input');
                const isChecked = gsSwitch.classList.contains('toggle-on') || gsSwitch.classList.contains('v-input--is-label-active') || gsSwitch.getAttribute('aria-checked') === 'true' || (inner && inner.checked);
                if (isChecked !== !!s.grayscale) {
                    gsSwitch.click(); // Toggle it
                }
            }

            // Auto Margin Target State
            const amSwitch = document.querySelector('#auto-clip-toggle-switch');
            if (amSwitch) {
                const inner = amSwitch.tagName.toLowerCase() === 'input' ? amSwitch : amSwitch.querySelector('input');
                const isChecked = amSwitch.classList.contains('toggle-on') || amSwitch.classList.contains('v-input--is-label-active') || amSwitch.getAttribute('aria-checked') === 'true' || (inner && inner.checked);
                if (isChecked !== !!s.autoMargin) {
                    amSwitch.click(); // Toggle it
                }
            }

            this.toast(Lang.t('imageAdjusted'), true);
        }, 150); // slight delay allowing panel to reveal / mount
    },

    update: function () {
        this.create(); // Ensure exists

        // --- Toggle Display of Article, Author, Filename ---
        const hasBiblioData = !!State.metadata.manualCitation.trim();

        const uiArticle = document.getElementById('ndl-ui-article');
        const uiAuthor = document.getElementById('ndl-ui-author');
        const uiFilenameGroup = document.getElementById('ndl-ui-filename-group');
        const uiSettingsArea = document.getElementById('ndl-settings-area');
        const uiMaxContent = document.getElementById('ndl-max-content');

        const displayStyle = hasBiblioData ? 'block' : 'none';

        if (uiArticle) uiArticle.style.display = displayStyle;
        if (uiAuthor) uiAuthor.style.display = displayStyle;
        if (uiFilenameGroup) uiFilenameGroup.style.display = displayStyle;
        // Hide the entire content area when no biblio data
        if (uiMaxContent) uiMaxContent.style.display = hasBiblioData ? 'flex' : 'none';

        // Settings area is toggled by link, but should also be forced closed if group is hidden
        if (!hasBiblioData && uiSettingsArea) {
            uiSettingsArea.style.display = 'none';
        }
        // --------------------------------------------------

        // Article Select
        const artSel = document.getElementById('ndl-renamer-article');
        const toc = State.metadata.tocItems;
        if (artSel.options.length !== toc.length) {
            artSel.innerHTML = '';
            toc.forEach((item, idx) => {
                const opt = document.createElement('option');
                opt.value = idx;
                opt.textContent = (item.title.length > 30 ? item.title.substring(0, 30) + '...' : item.title) + (item.isActive ? ' (現在)' : '');
                artSel.appendChild(opt);
            });
        }
        artSel.value = State.metadata.selectedIndex;

        // Author Select - Show all unique authors from all TOC items for cross-selection
        const authSel = document.getElementById('ndl-renamer-author');
        const currentAuths = State.metadata.authors;
        // Collect all unique authors from all TOC items
        const allAuthors = new Set();
        State.metadata.tocItems.forEach(item => {
            if (item.authors) item.authors.forEach(a => allAuthors.add(a));
        });
        // Also include current authors (from fallback etc.)
        currentAuths.forEach(a => allAuthors.add(a));
        // Build ordered list: current article's authors first, then others
        const orderedAuthors = [...currentAuths];
        allAuthors.forEach(a => {
            if (!orderedAuthors.includes(a)) orderedAuthors.push(a);
        });
        const newOptsStr = orderedAuthors.join(',');
        const currentOptsStr = Array.from(authSel.options).map(o => o.value).join(',');
        if (currentOptsStr !== newOptsStr) {
            authSel.innerHTML = '';
            orderedAuthors.forEach(a => {
                const opt = document.createElement('option');
                opt.value = a;
                // Mark authors not from the current article
                opt.textContent = a;
                authSel.appendChild(opt);
            });
        }
        authSel.value = State.metadata.selectedAuthor;

        // Filename Input
        const fnIn = document.getElementById('ndl-renamer-filename');
        // Only update value if NOT actively editing it (to avoid overwriting user while typing)
        if (document.activeElement !== fnIn) {
            fnIn.value = State.getFilename();
        }

        // Restore styles if they were loaded previously with placeholder styles
        if (artSel) {
            artSel.style.color = 'var(--ndl-input-text)';
            artSel.disabled = false;
        }
        if (authSel) {
            authSel.style.color = 'var(--ndl-input-text)';
            authSel.disabled = false;
        }
        if (fnIn) {
            fnIn.style.color = 'var(--ndl-file-color)';
            fnIn.disabled = false;
        }

        // Manual Citation Input
        const manIn = document.getElementById('ndl-renamer-manual');
        if (manIn && document.activeElement !== manIn) {
            manIn.value = State.metadata.manualCitation;
        }

        // Debug
        const dbg = document.getElementById('ndl-debug-citation');
        if (dbg) dbg.textContent = State.metadata.debugCitation || '(抽出待機中...)';
    },

    copyToClipboard: function () {
        const fn = State.getFilename();
        navigator.clipboard.writeText(fn).then(() => {
            this.toast(Lang.t('copySuccess', fn), true);
            // Visual feedback on copy button
            const copyBtn = document.getElementById('ndl-renamer-copy');
            if (copyBtn) {
                const origBg = copyBtn.style.background;
                const origText = copyBtn.textContent;
                copyBtn.style.background = '#22c55e';
                copyBtn.textContent = '✓';
                setTimeout(() => { copyBtn.style.background = origBg; copyBtn.textContent = origText; }, 1200);
            }
        })
            .catch(() => {
                const ta = document.createElement('textarea');
                ta.value = fn;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                this.toast(Lang.t('copySuccess', fn), true);
            });
    },

    toast: function (msg, success, persistent) {
        let t = document.getElementById('ndl-toast');
        const panel = document.getElementById(this.panelId);
        if (!t) {
            t = document.createElement('div');
            t.id = 'ndl-toast';
            document.body.appendChild(t);
        }
        if (panel) {
            const panelRect = panel.getBoundingClientRect();
            t.style.cssText = `
                position: fixed; z-index: 1000000;
                left: ${panelRect.left}px;
                top: ${panelRect.top - 24}px;
                width: ${panelRect.width}px;
                padding: 3px 6px; border: none; border-radius: 0;
                font-size: 11px; font-weight: bold;
                background: #726C3A; color: #FFFFFF;
                pointer-events: none;
                text-align: center; box-sizing: border-box;
                overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
            `;
        } else {
            t.style.cssText = `position: fixed; top: 20px; right: 20px; padding: 3px 6px; background: #726C3A; color: #FFFFFF; z-index: 1000000; border: none; border-radius: 0; font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;
        }
        t.textContent = msg;
        t.style.display = 'block';

        if (this._toastTimer) { clearTimeout(this._toastTimer); this._toastTimer = null; }
        if (this._pasteHandler) { document.removeEventListener('paste', this._pasteHandler); this._pasteHandler = null; }

        if (persistent) {
            const dismissToast = () => {
                t.style.display = 'none';
                document.removeEventListener('paste', dismissToast);
                document.removeEventListener('visibilitychange', onVisChange);
                this._pasteHandler = null;
            };
            const onVisChange = () => {
                if (document.hidden) dismissToast();
            };
            this._pasteHandler = dismissToast;
            document.addEventListener('paste', dismissToast);
            document.addEventListener('visibilitychange', onVisChange);
        } else {
            this._toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2000);
        }
    }
};

// --- Background Sync ---
const Background = {
    sync: function () {
        try {
            chrome.runtime.sendMessage({
                action: 'update_metadata',
                metadata: { filename: State.getFilename() }
            });
        } catch (e) { }
    },
    restore: function () {
        try {
            chrome.runtime.sendMessage({ action: 'get_latest_metadata' }, (res) => {
                if (res && res.filename) {
                    State.metadata.fallbackFilename = res.filename;
                    UI.update();
                }
            });
        } catch (e) { }
    }
}

// --- Init ---

function main() {
    try {
        console.log("NDL Renamer Starting...");

        // Initial data load from storage before first update
        chrome.storage.sync.get(['ndl_image_presets', 'ndl_last_preset'], (res) => {
            State.metadata.imagePresets = res.ndl_image_presets || {};
            State.metadata.currentPresetId = res.ndl_last_preset || '';

            State.update();
            Background.restore();

            let debounceTimer = null;
            const observer = new MutationObserver(() => {
                if (!chrome.runtime?.id) {
                    observer.disconnect();
                    return;
                }
                if (debounceTimer) clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    if (!chrome.runtime?.id) return;
                    State.update();
                }, 1000);
            });
            observer.observe(document.body, { childList: true, subtree: true });
        });

        // (Removed crop interception as per user request to disable manual cropping support)
        document.addEventListener('click', (e) => {
            if (!chrome.runtime?.id) return;
            if (e.target.closest('#ndl-renamer-panel')) return;

            const t = e.target.closest('a, button, input[type="submit"]');
            if (t) {
                const txt = (t.textContent || t.value || '').toLowerCase();
                if (txt.match(/pdf|download|print|保存|印刷|ダウンロード/)) {
                    UI.copyToClipboard();
                }
            }
        }, true);

    } catch (e) {
        console.error("NDL Renamer Critical Error:", e);
    }
}

window.addEventListener('load', main);
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    main();
}
