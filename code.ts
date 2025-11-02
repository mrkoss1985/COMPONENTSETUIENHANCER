figma.showUI(__html__, { width: 500, height: 64 });

let isPluginUIExpanded = false;
const processedSets = new Set<string>();

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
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
        if (processedSets.has(node.id)) {
          return;
        }
        processedSets.add(node.id);
        const components = node.children;
        console.log(`Sending ${components.length} components for set ${node.name}`);
        for (let i = 0; i < components.length; i++) {
          const component = components[i];
          if (component.type !== 'COMPONENT') {
            figma.notify(`Не удалось обработать компонент ${component.name} из набора ${node.name}`);
            return;
          } else {
            let vrntPrp = null;
            if ("variantProperties" in component) {
              // @ts-ignore: deprecated API, fallback for old variants
              vrntPrp = component.variantProperties;
            }
            const vectors = [];          
            const componentChild = component.children;
            for (let j = 0; j < componentChild.length; j++) {
              const child = componentChild[j];
              if (child.type === 'VECTOR') {
                const vector = child;
                const vectorFills = vector.fills;              
                let hexColor = null;
                if (Array.isArray(vectorFills) && vectorFills.length > 0) {
                  const firstFill = vectorFills[0];                  
                  if (firstFill.type === 'SOLID' && firstFill.color) {
                    const { r, g, b } = firstFill.color;
                    hexColor = rgbToHex(r, g, b);
                  }
                }              
                const vectorFillGeometryPathDataObj = vector.fillGeometry.map(item => item.data);
                const vectorViewBoxWidth = vector.absoluteBoundingBox?.width;
                const vectorViewBoxHeight = vector.absoluteBoundingBox?.height;
                vectors.push({
                  paths: vectorFillGeometryPathDataObj,
                  width: vectorViewBoxWidth,
                  height: vectorViewBoxHeight,
                  color: hexColor
                });
              }
            }
            figma.ui.postMessage({
              type: 'add-component-to-set',
              componentNumber: i,
              componentSetId: node.id,
              componentName: component.name,
              componentId: component.id,
              variantProperties: JSON.stringify(vrntPrp),
              vectors: vectors
            });
          }
          await new Promise(resolve => setTimeout(resolve, 1));
        }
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
