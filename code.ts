figma.showUI(__html__, { width: 500, height: 64 });

let isPluginUIExpanded = false;
const processedSets = new Set<string>();

figma.ui.onmessage = async (msg) => {
  switch (msg.type) {
    case "expandUImessage": {
      isPluginUIExpanded = !isPluginUIExpanded;
      switch (isPluginUIExpanded) {
        case true:
          figma.ui.resize(500, 600);
          break;
        case false:
          figma.ui.resize(500, 64);
          break;
      }
      break;
    }

    case "search-node-by-id": {
      const nodeId = msg.id;
      const node = await figma.getNodeByIdAsync(nodeId);      
      if (node?.type === 'COMPONENT_SET') {
        console.log('Found set:', node.name, ', id:', node.id);        
        // 1. Сначала отправляем базовую инфу о сете для создания контейнера
        /*figma.ui.postMessage({
          type: 'create-set-container',
          id: node.id,
          name: node.name,
          isAlreadyLoaded: processedSets.has(node.id)
        });*/
        // Если уже загружали - просто показываем
        if (processedSets.has(node.id)) {
          return;
        }        
        // 2. Помечаем как обработанный
        processedSets.add(node.id);        
        // 3. Асинхронно отправляем каждый компонент
        const components = node.children;
        console.log(`Sending ${components.length} components for set ${node.name}`);
        console.log(components);
        /*for (let i = 0; i < components.length; i++) {
          const component = components[i];          
          // Получаем данные компонента
          //const componentData = await extractComponentData(component);
          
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
        }*/
        
        // 4. Сигнал о завершении загрузки
        figma.ui.postMessage({
          type: 'set-loading-complete',
          setId: node.id
        });
      }
      break;
    }

  }
};

figma.on("run", async () => {
  figma.notify("Plugin started!", { timeout: 500 });
  await figma.loadAllPagesAsync();
  figma.notify("All pages loaded!", { timeout: 500 });
  figma.notify("Searching for Component sets", { timeout: 500 });
  const compSets = figma.root.findAll(node => {
    const isSet = node.type === "COMPONENT_SET";    
    return isSet;
  }) as ComponentSetNode[];
  figma.notify(`Found ${compSets.length} sets`, { timeout: 500 });
  try {      
    //console.log("Маппим данные...");
    const simplified = compSets.map(set => ({
      id: set.id,
      name: set.name
    }));    
    //console.log("Simplified data:", Object.keys(simplified).length);    
    figma.ui.postMessage({ 
      type: "component-sets",
      data: simplified, 
      length: Object.keys(simplified).length
    });
    console.log("Сообщение отправлено в UI");
  } catch (error) {
    console.error("Ошибка:", error);
    figma.notify("Ошибка: " + error);
  }
});
