"use strict";
// Добавь эту структуру для хранения обработанных сетов
const processedSets2 = new Set();
figma.ui.onmessage = async (msg) => {
    console.log("Получено сообщение:", msg);
    if (msg.type === 'search-node-by-id') {
        const nodeId = msg.id;
        const node = await figma.getNodeByIdAsync(nodeId);
        if ((node === null || node === void 0 ? void 0 : node.type) === 'COMPONENT_SET') {
            console.log('Found set:', node.name, ', id:', node.id);
            // 1. Сначала отправляем базовую инфу о сете для создания контейнера
            figma.ui.postMessage({
                type: 'create-set-container',
                id: node.id,
                name: node.name,
                isAlreadyLoaded: processedSets2.has(node.id)
            });
            // Если уже загружали - просто показываем
            if (processedSets2.has(node.id)) {
                return;
            }
            // 2. Помечаем как обработанный
            processedSets2.add(node.id);
            // 3. Асинхронно отправляем каждый компонент
            const components = node.children;
            console.log(`Sending ${components.length} components for set ${node.name}`);
            for (let i = 0; i < components.length; i++) {
                const component = components[i];
                // Получаем данные компонента
                const componentData = await extractComponentData(component);
                // Отправляем каждый компонент отдельным сообщением
                figma.ui.postMessage({
                    type: 'add-component-to-set',
                    setId: node.id,
                    componentIndex: i,
                    totalComponents: components.length,
                    data: componentData
                });
                // Небольшая задержка чтобы UI успевал обрабатывать
                await new Promise(resolve => setTimeout(resolve, 10));
            }
            // 4. Сигнал о завершении загрузки
            figma.ui.postMessage({
                type: 'set-loading-complete',
                setId: node.id
            });
        }
    }
    // ... остальной код
};
// Функция для извлечения данных компонента
async function extractComponentData(component) {
    const data = {
        id: component.id,
        name: component.name,
        type: component.type
    };
    // Если есть векторная графика
    if ('findAll' in component) {
        const vectors = component.findAll(node => node.type === 'VECTOR');
        if (vectors.length > 0) {
            data.vectors = [];
            for (const vector of vectors) {
                // Экспортируем как SVG
                try {
                    const svgData = await vector.exportAsync({
                        format: 'SVG',
                        svgOutlineText: true
                    });
                    // Конвертируем в base64 для передачи
                    const svgString = String.fromCharCode(...svgData);
                    const base64 = btoa(svgString);
                    data.vectors.push({
                        name: vector.name,
                        svg: base64,
                        width: vector.width,
                        height: vector.height
                    });
                }
                catch (error) {
                    console.error('Error exporting vector:', error);
                }
            }
        }
    }
    return data;
}
