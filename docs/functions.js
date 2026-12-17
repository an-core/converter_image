    (function() {
            const dropZone = document.getElementById('dropZone');
            const fileInput = document.getElementById('fileInput');
            const previewWrapper = document.getElementById('previewWrapper');
            const previewImage = document.getElementById('previewImage');
            const fileInfo = document.getElementById('fileInfo');
            const formatSelect = document.getElementById('formatSelect');
            const qualityRange = document.getElementById('qualityRange');
            const qualityLabel = document.getElementById('qualityLabel');
            const qualityValue = document.getElementById('qualityValue');
            const convertBtn = document.getElementById('convertBtn');
            const clearBtn = document.getElementById('clearBtn');
            const resultArea = document.getElementById('resultArea');
            const resultImage = document.getElementById('resultImage');
            const downloadLink = document.getElementById('downloadLink');
            const themeToggle = document.getElementById('themeToggle');

            const resizeBlock = document.getElementById('resizeBlock');
            const widthInput = document.getElementById('widthInput');
            const heightInput = document.getElementById('heightInput');
            const keepRatio = document.getElementById('keepRatio');
            const resizeBtn = document.getElementById('resizeBtn');

            let originalFile = null;
            let originalDataURL = null;
            let currentDataURL = null;
            let originalWidth = 0;
            let originalHeight = 0;
            let currentWidth = 0;
            let currentHeight = 0;
            let isProcessing = false;

            function getPreferredTheme() {
                const saved = localStorage.getItem('imageConverterTheme');
                if (saved === 'dark' || saved === 'light') return saved;
                if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
                return 'light';
            }

            function applyTheme(theme) {
                const body = document.body;
                if (theme === 'dark') {
                    body.classList.add('dark-theme');
                    themeToggle.textContent = '☀️';
                    themeToggle.setAttribute('aria-label', 'Переключить на светлую тему');
                    themeToggle.title = 'Светлая тема';
                } else {
                    body.classList.remove('dark-theme');
                    themeToggle.textContent = '🌙';
                    themeToggle.setAttribute('aria-label', 'Переключить на тёмную тему');
                    themeToggle.title = 'Тёмная тема';
                }
                localStorage.setItem('imageConverterTheme', theme);
            }

            function toggleTheme() {
                const isDark = document.body.classList.contains('dark-theme');
                applyTheme(isDark ? 'light' : 'dark');
            }

            const initialTheme = getPreferredTheme();
            applyTheme(initialTheme);
            themeToggle.addEventListener('click', toggleTheme);
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
                if (!localStorage.getItem('imageConverterTheme')) {
                    applyTheme(e.matches ? 'dark' : 'light');
                }
            });

            function updateQualityDisplay(val) {
                const q = parseInt(val, 10);
                qualityLabel.textContent = q + '%';
                qualityValue.textContent = (q / 100).toFixed(2);
            }
            updateQualityDisplay(qualityRange.value);
            qualityRange.addEventListener('input', function() {
                updateQualityDisplay(this.value);
            });

            function showPreview(dataURL, file) {
                previewImage.src = dataURL;
                const size = (file.size / 1024).toFixed(1) + ' KB';
                const name = file.name || 'изображение';
                fileInfo.textContent = name + '  •  ' + size;
                previewWrapper.classList.add('visible');
                convertBtn.disabled = false;
                clearBtn.disabled = false;
                resizeBtn.disabled = false;
                resizeBlock.classList.add('visible');

                const img = new Image();
                img.onload = function() {
                    originalWidth = img.width;
                    originalHeight = img.height;
                    currentWidth = originalWidth;
                    currentHeight = originalHeight;
                    if (!widthInput.value) widthInput.value = originalWidth;
                    if (!heightInput.value) heightInput.value = originalHeight;
                    originalDataURL = dataURL;
                    currentDataURL = dataURL;
                };
                img.src = dataURL;

                resultArea.classList.remove('visible');
                downloadLink.href = '#';
                downloadLink.download = 'converted';
                resultImage.src = '';
            }

            function resetAll() {
                originalFile = null;
                originalDataURL = null;
                currentDataURL = null;
                originalWidth = 0;
                originalHeight = 0;
                currentWidth = 0;
                currentHeight = 0;
                previewWrapper.classList.remove('visible');
                previewImage.src = '';
                fileInfo.textContent = '';
                resultArea.classList.remove('visible');
                resultImage.src = '';
                downloadLink.href = '#';
                downloadLink.download = 'converted';
                convertBtn.disabled = true;
                clearBtn.disabled = true;
                resizeBtn.disabled = true;
                resizeBlock.classList.remove('visible');
                widthInput.value = '';
                heightInput.value = '';
                isProcessing = false;
            }

            function handleFile(file) {
                if (!file || !file.type.startsWith('image/')) {
                    alert('Пожалуйста, выберите изображение.');
                    return;
                }
                originalFile = file;
                const reader = new FileReader();
                reader.onload = function(e) {
                    const dataURL = e.target.result;
                    showPreview(dataURL, file);
                };
                reader.readAsDataURL(file);
            }

            function updateDimensions(changed) {
                if (!keepRatio.checked) return;
                const w = parseInt(widthInput.value);
                const h = parseInt(heightInput.value);
                if (isNaN(w) || isNaN(h) || w < 1 || h < 1) return;

                if (changed === 'width') {
                    const ratio = originalWidth / originalHeight;
                    const newHeight = Math.round(w / ratio);
                    heightInput.value = newHeight;
                } else if (changed === 'height') {
                    const ratio = originalWidth / originalHeight;
                    const newWidth = Math.round(h * ratio);
                    widthInput.value = newWidth;
                }
            }

            widthInput.addEventListener('input', function() {
                if (keepRatio.checked) {
                    updateDimensions('width');
                }
            });
            heightInput.addEventListener('input', function() {
                if (keepRatio.checked) {
                    updateDimensions('height');
                }
            });

            function applyResize() {
                if (!currentDataURL) return;
                if (isProcessing) return;

                let newWidth = parseInt(widthInput.value);
                let newHeight = parseInt(heightInput.value);
                if (isNaN(newWidth) || isNaN(newHeight) || newWidth < 1 || newHeight < 1) {
                    alert('Введите корректные размеры (целые положительные числа).');
                    return;
                }

                if (keepRatio.checked) {
                    const ratio = originalWidth / originalHeight;
                    const actualRatio = newWidth / newHeight;
                    if (Math.abs(actualRatio - ratio) > 0.01) {
                        newHeight = Math.round(newWidth / ratio);
                        heightInput.value = newHeight;
                    }
                }

                isProcessing = true;
                resizeBtn.disabled = true;
                resizeBtn.textContent = '⏳ Обработка...';

                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    canvas.width = newWidth;
                    canvas.height = newHeight;
                    const ctx = canvas.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, 0, 0, newWidth, newHeight);

                    const resizedDataURL = canvas.toDataURL('image/png');
                    currentDataURL = resizedDataURL;
                    currentWidth = newWidth;
                    currentHeight = newHeight;

                    previewImage.src = resizedDataURL;
                    const size = (resizedDataURL.length * 3 / 4 / 1024).toFixed(1) + ' KB';
                    fileInfo.textContent = `Размер: ${newWidth}×${newHeight}  •  ~${size}`;

                    resultArea.classList.remove('visible');
                    downloadLink.href = '#';
                    downloadLink.download = 'converted';
                    resultImage.src = '';

                    isProcessing = false;
                    resizeBtn.disabled = false;
                    resizeBtn.textContent = 'Применить размер';
                    alert(`✅ Размер изменён на ${newWidth}×${newHeight}`);
                };
                img.onerror = function() {
                    alert('Ошибка загрузки изображения для изменения размера.');
                    isProcessing = false;
                    resizeBtn.disabled = false;
                    resizeBtn.textContent = 'Применить размер';
                };
                img.src = currentDataURL;
            }

            resizeBtn.addEventListener('click', applyResize);

            function convertImage() {
                if (!currentDataURL) return;
                if (isProcessing) return;
                const format = formatSelect.value;
                const quality = parseFloat(qualityRange.value) / 100;

                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    if (format === 'image/jpeg') {
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                    ctx.drawImage(img, 0, 0);

                    const mimeType = format;
                    if (mimeType === 'image/bmp' || mimeType === 'image/gif') {
                        try {
                            const dataURL = canvas.toDataURL(mimeType, quality);
                            downloadFromDataURL(dataURL, mimeType);
                            showResult(dataURL);
                        } catch (e) {
                            alert('К сожалению, ваш браузер не поддерживает экспорт в формат ' + mimeType);
                        }
                        return;
                    }

                    try {
                        canvas.toBlob(function(blob) {
                            if (!blob) {
                                const dataURL = canvas.toDataURL(mimeType, quality);
                                downloadFromDataURL(dataURL, mimeType);
                                showResult(dataURL);
                                return;
                            }
                            const url = URL.createObjectURL(blob);
                            downloadLink.href = url;
                            const ext = mimeType.split('/')[1];
                            downloadLink.download = 'converted.' + ext;
                            resultImage.src = url;
                            resultArea.classList.add('visible');
                        }, mimeType, quality);
                    } catch (e) {
                        try {
                            const dataURL = canvas.toDataURL(mimeType, quality);
                            downloadFromDataURL(dataURL, mimeType);
                            showResult(dataURL);
                        } catch (err) {
                            alert('Ошибка при конвертации: ' + err.message);
                        }
                    }
                };
                img.onerror = function() {
                    alert('Не удалось загрузить изображение для конвертации.');
                };
                img.src = currentDataURL;
            }

            function downloadFromDataURL(dataURL, mimeType) {
                downloadLink.href = dataURL;
                const ext = mimeType.split('/')[1];
                downloadLink.download = 'converted.' + ext;
            }

            function showResult(dataURL) {
                resultImage.src = dataURL;
                resultArea.classList.add('visible');
                if (!downloadLink.href || downloadLink.href === '#') {
                    downloadLink.href = dataURL;
                    const ext = formatSelect.value.split('/')[1];
                    downloadLink.download = 'converted.' + ext;
                }
            }

            dropZone.addEventListener('click', function(e) {
                if (e.target === fileInput) return;
                fileInput.click();
            });
            dropZone.addEventListener('dragover', function(e) {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });
            dropZone.addEventListener('dragleave', function(e) {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
            });
            dropZone.addEventListener('drop', function(e) {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    handleFile(files[0]);
                }
            });
            fileInput.addEventListener('change', function(e) {
                if (this.files.length > 0) {
                    handleFile(this.files[0]);
                }
                this.value = '';
            });

            convertBtn.addEventListener('click', convertImage);
            clearBtn.addEventListener('click', resetAll);

            console.log('Редактор изображений загружен. Тема:', initialTheme);
        })();