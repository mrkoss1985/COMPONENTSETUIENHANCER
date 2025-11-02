figma.showUI(__html__, { width: 500, height: 64 });

let isPluginUIExpanded = false;
const processedSets = new Set<string>();


function getAllVectors(node: SceneNode): VectorNode[] {
  let vectors: VectorNode[] = [];
  // Если это вектор — добавляем
  if (node.type === "VECTOR") {
    vectors.push(node as VectorNode);
  }
  // Если это контейнер с детьми — рекурсивно проходим по ним
  if ("children" in node) {
    for (const child of node.children) {
      vectors = vectors.concat(getAllVectors(child));
    }
  }
  return vectors;
}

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
        //console.log(components);
        for (let i = 0; i < components.length; i++) {
          const component = components[i];
          if (component.type !== 'COMPONENT') {
            figma.notify(`Не удалось обработать компонент ${component.name} из набора ${node.name}`);
            return;
          } else {
            //console.log(component);
            //const vrntPrp = component?.variantProperties;
            let vrntPrp = null;
            if ("variantProperties" in component) {
              // @ts-ignore: deprecated API, fallback for old variants
              vrntPrp = component.variantProperties;
            }
            //const cmnntPrp = component.componentPropertyDefinitions;
            //console.log(cmnntPrp);
            //console.log(vrntPrp);
            // Получаем данные компонента
            //const componentData = await extractComponentData(component);

            /*const componentChild = component.children;
            for (let i = 0; i < componentChild.length; i++) {
              const child = componentChild[i];
              if (child.type === 'VECTOR') {
                const vector = child;
                const vectorFill = vector.fills;
                const vectorFillGeometryPathDataObj = vector.fillGeometry.map(item => item.data);
                const vectorViewBoxWidth = vector.absoluteBoundingBox?.width;
                const vectorViewBoxHeight = vector.absoluteBoundingBox?.height;
              }
            }*/
            // Отправляем каждый вектор отдельным сообщением
            const vectors = getAllVectors(component);
            console.log(`Sending ${vectors.length} vectors for component ${component.name}`);
            console.log(vectors);
            
            // Отправляем каждый компонент отдельным сообщением
            figma.ui.postMessage({
              type: 'add-component-to-set',
              componentNumber: i,
              componentSetId: node.id,
              componentName: component.name,
              componentId: component.id,
              variantProperties: JSON.stringify(vrntPrp),
            });
          }          
          // Небольшая задержка чтобы UI успевал обрабатывать
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      
        // 4. Сигнал о завершении загрузки
        /*figma.ui.postMessage({
          type: 'set-loading-complete',
          setId: node.id
        });*/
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
