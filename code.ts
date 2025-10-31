figma.showUI(__html__, { width: 500, height: 64 });

let isPluginUIExpanded = false;

figma.ui.onmessage = async (msg) => {
  switch (msg.type) {
    case "expandUImessage":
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
};

figma.on("run", async () => {
  figma.notify("Plugin started!", { timeout: 500 });

  /*const pages = figma.root.children;
  const totalPages = pages.length;
  for (let i = 0; i < pages.length; i++) {
    await pages[i].loadAsync();
    figma.ui.postMessage({
      type: 'progress',
      current: i + 1,
      total: totalPages,
      percentage: Math.round(((i + 1) / totalPages) * 100)
    });
  }*/

  await figma.loadAllPagesAsync();
  figma.notify("All pages loaded!", { timeout: 500 });
  figma.notify("Searching for Component sets", { timeout: 500 });
  const compSets = figma.root.findAll(node => {
    const isSet = node.type === "COMPONENT_SET";    
    return isSet;
  }) as ComponentSetNode[];
  figma.notify(`Found ${compSets.length} sets`, { timeout: 500 });
  try {      
    console.log("Маппим данные...");
    const simplified = compSets.map(set => ({
      id: set.id,
      name: set.name
    }));    
    console.log("Simplified data:", Object.keys(simplified).length);    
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
