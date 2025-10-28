

figma.showUI(__html__, { width: 400, height: 56 });

figma.on("run", async () => {
  console.log("Плагин запустился!");
  await figma.loadAllPagesAsync();
  console.log("Страницы загружены!");
  figma.notify("Все страницы загружены!", { timeout: 500 });
  console.log("Начинаем поиск...");
  const compSets = figma.root.findAll(node => {
    const isSet = node.type === "COMPONENT_SET";    
    return isSet;
  }) as ComponentSetNode[];  
  console.log("Всего найдено сетов:", compSets.length);
  figma.notify(`Found ${compSets.length} sets`, { timeout: 500 });
  // Проверяем каждый сет отдельно
  /*compSets.forEach((set, index) => {
    console.log(`Сет ${index}:`, {
      id: set.id,
      name: set.name,
      type: set.type
    });
  });*/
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
console.log("Скрипт плагина загружен");

let isNewUIsize = false;
figma.ui.onmessage = async (msg) => {
  console.log("Получено сообщение:", msg);  
  if (msg.type === "newUIsize") {
    if (!isNewUIsize) {
      try {
        figma.ui.resize(msg.width, msg.height);
      } catch (error) {
        console.error("Ошибка:", error);
        figma.notify("Ошибка: " + error);
      }
      isNewUIsize = true;
    } else {
      try {
        figma.ui.resize(400, 56);
      } catch (error) {
        console.error("Ошибка:", error);
        figma.notify("Ошибка: " + error);
      }
      isNewUIsize = false;
    }
  }

  if (msg.type === 'search-node-by-id') {
    const nodeId = msg.id;
    const searchNodeById = figma.getNodeByIdAsync(nodeId);
    searchNodeById.then((node) => {
      if (node?.type === 'COMPONENT_SET') {
        console.log('Found set:', node.name, ', id:', node.id);
        figma.ui.postMessage({
          type: 'search-result-for-set',
          id: node.id,
          name: node.name
        });
      }
    });
  }
}

figma.on("selectionchange", async () => {
  const selection = figma.currentPage.selection;
  if (!selection.length) {
    figma.notify("Blank click", { timeout: 500 });
    return;
  }
  if (selection.length === 1) {
    const selNode = selection[0];
    if (selNode.type === "INSTANCE") {
      selNode.getMainComponentAsync().then((maincomponent) => {
        if (maincomponent) {
          const parentSet = maincomponent.parent;
          if (parentSet) {
            console.log("ParentSet:", parentSet.name, ", id:", parentSet.id);
            figma.ui.postMessage({
              type: "parentSetOfSelectedInstance",
              parentSetId: parentSet.id,
              parentSetName: parentSet.name
            });
          }
        }
      })
    } else {
      figma.notify(`Selected ${selNode.type}`, { timeout: 500 });
    }
  }
});



/*(async () => {
  console.log("Плагин запустился!");
  await figma.loadAllPagesAsync();
  console.log("Страницы загружены!");
  figma.notify("Все страницы загружены!");
})();*/

/*async function findAllComponentSets() {
  console.log("findAllComponentSets вызвана!");
  await figma.loadAllPagesAsync();
  
  console.log("Начинаем поиск...");
  const compSets = figma.root.findAll(node => {
    const isSet = node.type === "COMPONENT_SET";
    if (isSet) {
      console.log("Нашли сет:", node.id, node.name);
    }
    return isSet;
  }) as ComponentSetNode[];
  
  console.log("Всего найдено сетов:", compSets.length);
  
  // Проверяем каждый сет отдельно
  compSets.forEach((set, index) => {
    console.log(`Сет ${index}:`, {
      id: set.id,
      name: set.name,
      type: set.type
    });
  });
  
  return compSets;
}*/

/*figma.ui.onmessage = async (msg) => {
  console.log("Получено сообщение:", msg);
  
  if (msg.type === "test") {
    try {
      console.log("Обрабатываем test...");
      const compSets = await findAllComponentSets();
      
      console.log("Маппим данные...");
      const simplified = compSets.map(set => ({
        id: set.id,
        name: set.name
      }));
      
      console.log("Simplified data:", Object.keys(simplified).length);
      
      figma.ui.postMessage({ 
        type: "component-sets",
        data: simplified 
      });
      
      console.log("Сообщение отправлено в UI");
    } catch (error) {
      console.error("Ошибка:", error);
      figma.notify("Ошибка: " + error);
    }
  }
};*/



/*figma.on("selectionchange", async () => {
  const selection = figma.currentPage.selection[0];
  console.log("selection", selection);
  figma.ui.postMessage({
    type: "info",
    message: "Информация о выделении:",
    selection: selection,
  });
  if (selection && selection.type === "INSTANCE") {
    try {
        // Получаем mainComponent асинхронно
        const mainComponent = await selection.getMainComponentAsync();
        if (mainComponent && mainComponent.parent && mainComponent.parent.type === "COMPONENT_SET") {
          const componentSet = mainComponent.parent;
          const variants = componentSet.children.map(c => ({
            id: c.id,
            name: c.name
          }));
          figma.ui.postMessage({
            type: "variants",
            message: "Варианты для текущей инстанции:",
            variants: variants,
          });
        }
    } catch (err) {
        console.error("Не удалось получить mainComponent:", err);
    }
  }
});*/

/*async function processVectorSelection() {
  const selection = figma.currentPage.selection[0];

  if (!selection) {
    figma.notify("Выберите фрейм или инстанс с вектором внутри");
    figma.closePlugin();
    return;
  }

  // Функция для поиска первого VectorNode
  function findVector(node: SceneNode): VectorNode | null {
    if (node.type === "VECTOR") {
      return node as VectorNode;
    }

    // Проверяем, есть ли у узла дочерние элементы
    if ("children" in node) {
      const parent = node as FrameNode | ComponentNode | InstanceNode | GroupNode | SectionNode;
      
      for (const child of parent.children) {
        const v = findVector(child);
        if (v) return v;
      }
    }

    return null;
  }

  const vector = findVector(selection);

  if (!vector) {
    figma.notify("Вектор внутри выбранного контейнера не найден");
    figma.closePlugin();
    return;
  }

  // Убеждаемся, что есть absoluteBoundingBox
  const bbox = vector.absoluteBoundingBox;
  
  if (!bbox) {
    figma.notify("У вектора нет absoluteBoundingBox");
    figma.closePlugin();
    return;
  }

  // Экспортируем данные вектора
  try {
    const vectorPaths = vector.vectorPaths?.map(p => p.data) ?? [];
    const fillColor = getFillColor(vector);
    const strokeColor = getStrokeColor(vector);
    
    const message = {
      frameName: selection.name,
      vectorName: vector.name,
      width: bbox.width,
      height: bbox.height,
      x: bbox.x,
      y: bbox.y,
      vectorPaths,
      preserveAspectRatio: vector.targetAspectRatio ?? "xMidYMid meet",
      fill: fillColor ? {
        color: fillColor.color,
        opacity: fillColor.opacity
      } : null,
      stroke: strokeColor ? {
        color: strokeColor.color,
        opacity: strokeColor.opacity,
        width: strokeColor.weight
      } : null
    };

    figma.ui.postMessage(message);
  } catch (error) {
    figma.notify(`Ошибка при обработке вектора: ${error}`);
    figma.closePlugin();
  }
}*/

// Функция для преобразования цвета Figma в hex формат SVG
/*function figmaColorToHex(color: RGB | RGBA): string {
  // Figma использует значения от 0 до 1, нужно преобразовать в 0-255
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  
  // Преобразуем в hex
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}*/

// Функция для получения цвета заливки
/*function getFillColor(node: VectorNode): { color: string; opacity: number } | null {
  if (!node.fills || node.fills === figma.mixed) {
    return null;
  }

  const fills = node.fills as ReadonlyArray<Paint>;
  const solidFill = fills.find(fill => fill.type === 'SOLID' && fill.visible !== false) as SolidPaint | undefined;

  if (solidFill) {
    return {
      color: figmaColorToHex(solidFill.color),
      opacity: solidFill.opacity ?? 1
    };
  }

  return null;
}*/

  // Функция для получения цвета обводки
/*function getStrokeColor(node: VectorNode): { color: string; opacity: number; weight: number } | null {
  // Проверяем наличие обводки и её толщину
  if (!node.strokes || node.strokes.length === 0 || 
      node.strokeWeight === figma.mixed || 
      node.strokeWeight === 0) {
    return null;
  }

  const strokes = node.strokes as ReadonlyArray<Paint>;
  const solidStroke = strokes.find(stroke => stroke.type === 'SOLID' && stroke.visible !== false) as SolidPaint | undefined;

  if (solidStroke) {
    return {
      color: figmaColorToHex(solidStroke.color),
      opacity: solidStroke.opacity ?? 1,
      weight: typeof node.strokeWeight === 'number' ? node.strokeWeight : 1
    };
  }

  return null;
}*/

  
// Запускаем асинхронную обработку
/*processVectorSelection().catch((error) => {
  figma.notify(`Непредвиденная ошибка: ${error}`);
  figma.closePlugin();
});*/