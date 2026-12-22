import type { DayOfWeek, Language, MealType } from '../types';

export interface Translations {
  appSubtitle: string;
  tabs: {
    planner: string;
    recipes: string;
    shopping: string;
    pantry: string;
    settings: string;
  };
  actions: {
    print: string;
    pdf: string;
    add: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    back: string;
  };
  meals: Record<MealType, string>;
  days: Record<DayOfWeek, string>;
  recipes: {
    title: string;
    newRecipe: string;
    editRecipe: string;
    searchPlaceholder: string;
    allCategories: string;
    emptyState: string;
    confirmDelete: string;
    fields: {
      title: string;
      description: string;
      servings: string;
      prepTime: string;
      image: string;
      uploadImage: string;
      removeImage: string;
      ingredients: string;
      ingredientName: string;
      quantity: string;
      unit: string;
      addIngredient: string;
      newUnitPlaceholder: string;
      steps: string;
      stepLabel: string;
      addStep: string;
      categories: string;
      newCategoryPlaceholder: string;
      nutrition: string;
      calories: string;
      carbs: string;
      protein: string;
      fat: string;
      fiber: string;
      sugar: string;
      calculateAi: string;
      calculatingAi: string;
      aiMissingKey: string;
      aiNoIngredients: string;
      aiSuccess: string;
      aiError: string;
    };
  };
  planner: {
    title: string;
    activePlan: string;
    newPlan: string;
    duplicatePlan: string;
    renamePlan: string;
    deletePlan: string;
    sendToShopping: string;
    sentToShoppingMsg: string;
    noIngredientsMsg: string;
    newPlanPrompt: string;
    renamePlanPrompt: string;
    confirmDeletePlan: string;
    emptySlot: string;
    modalTitle: string;
    chooseRecipe: string;
    noRecipesYet: string;
    orCustomDish: string;
    customDishPlaceholder: string;
    clearSlot: string;
    copySuffix: string;
  };
  shopping: {
    title: string;
    productPlaceholder: string;
    quantityPlaceholder: string;
    categoryLabel: string;
    newCategoryPlaceholder: string;
    moveCheckedToPantry: string;
    clearChecked: string;
    movedToPantryMsg: string;
    emptyState: string;
    pendingCount: string;
  };
  pantry: {
    title: string;
    productPlaceholder: string;
    quantityLabel: string;
    minQuantityLabel: string;
    searchPlaceholder: string;
    allCategories: string;
    emptyState: string;
    outOfStock: string;
    lowStock: string;
    sendToShopping: string;
    sentToShoppingMsg: string;
  };
  settings: {
    title: string;
    generalTitle: string;
    language: string;
    firstDay: string;
    calendar: string;
    calendars: {
      gregory: string;
      islamic: string;
      persian: string;
    };
    dateFormat: string;
    timeFormat: string;
    theme: string;
    lightMode: string;
    darkMode: string;
    previewLabel: string;
    backupTitle: string;
    backupDesc: string;
    exportJson: string;
    importJson: string;
    importSuccess: string;
    importError: string;
    githubTitle: string;
    githubDesc: string;
    githubTokenLabel: string;
    githubTokenPlaceholder: string;
    githubGistLabel: string;
    githubGistPlaceholder: string;
    uploadGithub: string;
    downloadGithub: string;
    githubUploadOk: string;
    githubDownloadOk: string;
    githubMissingToken: string;
    githubMissingGist: string;
    aiTitle: string;
    aiDesc: string;
    aiKeyLabel: string;
    aiKeyPlaceholder: string;
    aiKeyHint: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  es: {
    appSubtitle: 'Planificador de comidas',
    tabs: {
      planner: 'Planificador',
      recipes: 'Recetas',
      shopping: 'Compra',
      pantry: 'Despensa',
      settings: 'Configuración',
    },
    actions: {
      print: 'Imprimir',
      pdf: 'PDF',
      add: 'Añadir',
      save: 'Guardar',
      cancel: 'Cancelar',
      delete: 'Eliminar',
      edit: 'Editar',
      back: 'Volver',
    },
    meals: {
      breakfast: 'Desayuno',
      lunch: 'Comida',
      snack: 'Merienda',
      dinner: 'Cena',
    },
    days: {
      0: 'Domingo',
      1: 'Lunes',
      2: 'Martes',
      3: 'Miércoles',
      4: 'Jueves',
      5: 'Viernes',
      6: 'Sábado',
    },
    recipes: {
      title: 'Recetas',
      newRecipe: 'Nueva receta',
      editRecipe: 'Editar receta',
      searchPlaceholder: 'Buscar receta por nombre o ingrediente...',
      allCategories: 'Todas las categorías',
      emptyState: 'Todavía no tienes recetas guardadas. ¡Pulsa "Nueva receta" para añadir la primera!',
      confirmDelete: '¿Seguro que quieres eliminar esta receta?',
      fields: {
        title: 'Título de la receta',
        description: 'Descripción',
        servings: 'Raciones',
        prepTime: 'Tiempo de elaboración',
        image: 'Imagen de la receta',
        uploadImage: 'Subir foto',
        removeImage: 'Quitar foto',
        ingredients: 'Ingredientes',
        ingredientName: 'Ej: Harina, Tomate, Pollo...',
        quantity: 'Cantidad',
        unit: 'Unidad',
        addIngredient: 'Añadir ingrediente',
        newUnitPlaceholder: 'Nueva unidad (ej: ml, cdta)',
        steps: 'Instrucciones paso a paso',
        stepLabel: 'Paso',
        addStep: 'Añadir paso',
        categories: 'Categorías',
        newCategoryPlaceholder: 'Nueva categoría...',
        nutrition: 'Información nutricional (por ración)',
        calories: 'Calorías (kcal)',
        carbs: 'Carbohidratos (g)',
        protein: 'Proteínas (g)',
        fat: 'Grasas (g)',
        fiber: 'Fibra (g)',
        sugar: 'Azúcar (g)',
        calculateAi: 'Calcular con IA',
        calculatingAi: 'Calculando...',
        aiMissingKey: 'Configura primero tu API Key de Gemini en la pestaña Configuración.',
        aiNoIngredients: 'Añade al menos un ingrediente antes de calcular.',
        aiSuccess: 'Valores nutricionales calculados con IA. Puedes ajustarlos si lo necesitas.',
        aiError: 'No se pudo calcular con IA. Revisa tu conexión o tu API Key.',
      },
    },
    planner: {
      title: 'Planificador de comidas',
      activePlan: 'Combinación activa',
      newPlan: 'Nueva',
      duplicatePlan: 'Duplicar',
      renamePlan: 'Renombrar',
      deletePlan: 'Eliminar',
      sendToShopping: 'Enviar ingredientes a Compra',
      sentToShoppingMsg: 'ingredientes añadidos a la Lista de la compra.',
      noIngredientsMsg: 'No hay recetas con ingredientes asignadas en este menú.',
      newPlanPrompt: 'Nombre de la nueva combinación (ej: Semana 2, Menú ligero):',
      renamePlanPrompt: 'Nuevo nombre para esta combinación:',
      confirmDeletePlan: '¿Seguro que quieres eliminar esta combinación de menú?',
      emptySlot: 'Añadir comida...',
      modalTitle: 'Asignar comida',
      chooseRecipe: 'Elegir una receta guardada',
      noRecipesYet: 'Aún no tienes recetas guardadas. Puedes escribir un plato libre abajo.',
      orCustomDish: 'O escribir un plato libre',
      customDishPlaceholder: 'Ej: Tostadas con tomate y café...',
      clearSlot: 'Vaciar casilla',
      copySuffix: '(copia)',
    },
    shopping: {
      title: 'Lista de la compra',
      productPlaceholder: 'Producto (ej: Leche, Tomates...)',
      quantityPlaceholder: 'Cantidad (opcional)',
      categoryLabel: 'Categoría',
      newCategoryPlaceholder: 'Nueva categoría de compra...',
      moveCheckedToPantry: 'Pasar comprados a Despensa',
      clearChecked: 'Limpiar comprados',
      movedToPantryMsg: 'productos pasados a la Despensa.',
      emptyState: 'Tu lista de la compra está vacía. Añade el primer producto arriba.',
      pendingCount: 'pendientes',
    },
    pantry: {
      title: 'Despensa',
      productPlaceholder: 'Producto o alimento...',
      quantityLabel: 'Cantidad',
      minQuantityLabel: 'Aviso mínimo',
      searchPlaceholder: 'Buscar en la despensa...',
      allCategories: 'Todas las categorías',
      emptyState: 'Tu despensa está vacía. Añade tus productos para controlar el stock.',
      outOfStock: 'Agotado',
      lowStock: 'Stock bajo',
      sendToShopping: 'Añadir a Compra',
      sentToShoppingMsg: 'añadido a la Lista de la compra.',
    },
    settings: {
      title: 'Configuración',
      generalTitle: 'Preferencias generales',
      language: 'Idioma',
      firstDay: 'Primer día de la semana',
      calendar: 'Calendario',
      calendars: {
        gregory: 'Gregoriano',
        islamic: 'Islámico',
        persian: 'Persa',
      },
      dateFormat: 'Formato de fecha',
      timeFormat: 'Formato de hora',
      theme: 'Modo visual',
      lightMode: 'Claro',
      darkMode: 'Oscuro',
      previewLabel: 'Vista previa de fecha y hora',
      backupTitle: 'Copia de seguridad local',
      backupDesc: 'Descarga todos tus datos en un archivo JSON o restaura una copia anterior.',
      exportJson: 'Exportar copia (.json)',
      importJson: 'Importar copia (.json)',
      importSuccess: 'Copia de seguridad restaurada correctamente.',
      importError: 'El archivo seleccionado no es una copia válida de Kooki.',
      githubTitle: 'Sincronización entre dispositivos (GitHub)',
      githubDesc: 'Usa un Personal Access Token de GitHub con permiso "gist". Se guarda solo en este navegador.',
      githubTokenLabel: 'Personal Access Token (PAT)',
      githubTokenPlaceholder: 'ghp_xxxxxxxxxxxx...',
      githubGistLabel: 'ID del Gist (se rellena solo al subir por primera vez)',
      githubGistPlaceholder: 'Ej: a1b2c3d4e5f6...',
      uploadGithub: 'Subir a GitHub',
      downloadGithub: 'Descargar desde GitHub',
      githubUploadOk: 'Datos subidos a tu Gist privado de GitHub.',
      githubDownloadOk: 'Datos descargados y sincronizados desde GitHub.',
      githubMissingToken: 'Introduce primero tu Token de GitHub.',
      githubMissingGist: 'Introduce el ID del Gist para poder descargar tus datos.',
      aiTitle: 'Bot de IA nutricional (Google Gemini)',
      aiDesc: 'Pega tu API Key gratuita de Google AI Studio para calcular calorías y macros automáticamente en tus recetas.',
      aiKeyLabel: 'API Key de Gemini',
      aiKeyPlaceholder: 'AIzaSy...',
      aiKeyHint: 'Se guarda solo en este navegador y nunca se incluye en las copias de seguridad.',
    },
  },
  ca: {
    appSubtitle: 'Planificador de menjars',
    tabs: {
      planner: 'Planificador',
      recipes: 'Receptes',
      shopping: 'Compra',
      pantry: 'Rebost',
      settings: 'Configuració',
    },
    actions: {
      print: 'Imprimir',
      pdf: 'PDF',
      add: 'Afegir',
      save: 'Desar',
      cancel: 'Cancel·lar',
      delete: 'Eliminar',
      edit: 'Editar',
      back: 'Tornar',
    },
    meals: {
      breakfast: 'Esmorzar',
      lunch: 'Dinar',
      snack: 'Berenar',
      dinner: 'Sopar',
    },
    days: {
      0: 'Diumenge',
      1: 'Dilluns',
      2: 'Dimarts',
      3: 'Dimecres',
      4: 'Dijous',
      5: 'Divendres',
      6: 'Dissabte',
    },
    recipes: {
      title: 'Receptes',
      newRecipe: 'Nova recepta',
      editRecipe: 'Editar recepta',
      searchPlaceholder: 'Cercar recepta per nom o ingredient...',
      allCategories: 'Totes les categories',
      emptyState: 'Encara no tens receptes desades. Prem "Nova recepta" per afegir la primera!',
      confirmDelete: 'Segur que vols eliminar aquesta recepta?',
      fields: {
        title: 'Títol de la recepta',
        description: 'Descripció',
        servings: 'Racions',
        prepTime: "Temps d'elaboració",
        image: 'Imatge de la recepta',
        uploadImage: 'Pujar foto',
        removeImage: 'Treure foto',
        ingredients: 'Ingredients',
        ingredientName: 'Ex: Farina, Tomàquet, Pollastre...',
        quantity: 'Quantitat',
        unit: 'Unitat',
        addIngredient: 'Afegir ingredient',
        newUnitPlaceholder: 'Nova unitat (ex: ml, cullerada)',
        steps: 'Instruccions pas a pas',
        stepLabel: 'Pas',
        addStep: 'Afegir pas',
        categories: 'Categories',
        newCategoryPlaceholder: 'Nova categoria...',
        nutrition: 'Informació nutricional (per ració)',
        calories: 'Calories (kcal)',
        carbs: 'Carbohidrats (g)',
        protein: 'Proteïnes (g)',
        fat: 'Greixos (g)',
        fiber: 'Fibra (g)',
        sugar: 'Sucre (g)',
        calculateAi: 'Calcular amb IA',
        calculatingAi: 'Calculant...',
        aiMissingKey: 'Configura primer la teva API Key de Gemini a la pestanya Configuració.',
        aiNoIngredients: 'Afegeix almenys un ingredient abans de calcular.',
        aiSuccess: 'Valors nutricionals calculats amb IA. Pots ajustar-los si cal.',
        aiError: "No s'ha pogut calcular amb IA. Revisa la connexió o l'API Key.",
      },
    },
    planner: {
      title: 'Planificador de menjars',
      activePlan: 'Combinació activa',
      newPlan: 'Nova',
      duplicatePlan: 'Duplicar',
      renamePlan: 'Canviar nom',
      deletePlan: 'Eliminar',
      sendToShopping: 'Enviar ingredients a Compra',
      sentToShoppingMsg: 'ingredients afegits a la Llista de la compra.',
      noIngredientsMsg: 'No hi ha receptes amb ingredients assignades en aquest menú.',
      newPlanPrompt: 'Nom de la nova combinació (ex: Setmana 2, Menú lleuger):',
      renamePlanPrompt: 'Nou nom per a aquesta combinació:',
      confirmDeletePlan: 'Segur que vols eliminar aquesta combinació de menú?',
      emptySlot: 'Afegir menjar...',
      modalTitle: 'Assignar menjar',
      chooseRecipe: 'Triar una recepta desada',
      noRecipesYet: 'Encara no tens receptes desades. Pots escriure un plat lliure a sota.',
      orCustomDish: 'O escriure un plat lliure',
      customDishPlaceholder: 'Ex: Torrades amb tomàquet i cafè...',
      clearSlot: 'Buidar casella',
      copySuffix: '(còpia)',
    },
    shopping: {
      title: 'Llista de la compra',
      productPlaceholder: 'Producte (ex: Llet, Tomàquets...)',
      quantityPlaceholder: 'Quantitat (opcional)',
      categoryLabel: 'Categoria',
      newCategoryPlaceholder: 'Nova categoria de compra...',
      moveCheckedToPantry: 'Passar comprats al Rebost',
      clearChecked: 'Netejar comprats',
      movedToPantryMsg: 'productes passats al Rebost.',
      emptyState: 'La teva llista de la compra està buida. Afegeix el primer producte a dalt.',
      pendingCount: 'pendents',
    },
    pantry: {
      title: 'Rebost',
      productPlaceholder: 'Producte o aliment...',
      quantityLabel: 'Quantitat',
      minQuantityLabel: 'Avís mínim',
      searchPlaceholder: 'Cercar al rebost...',
      allCategories: 'Totes les categories',
      emptyState: "El teu rebost està buit. Afegeix productes per controlar-ne l'estoc.",
      outOfStock: 'Esgotat',
      lowStock: 'Estoc baix',
      sendToShopping: 'Afegir a Compra',
      sentToShoppingMsg: 'afegit a la Llista de la compra.',
    },
    settings: {
      title: 'Configuració',
      generalTitle: 'Preferències generals',
      language: 'Idioma',
      firstDay: 'Primer dia de la setmana',
      calendar: 'Calendari',
      calendars: {
        gregory: 'Gregorià',
        islamic: 'Islàmic',
        persian: 'Persa',
      },
      dateFormat: 'Format de data',
      timeFormat: "Format d'hora",
      theme: 'Mode visual',
      lightMode: 'Clar',
      darkMode: 'Fosc',
      previewLabel: 'Vista prèvia de data i hora',
      backupTitle: 'Còpia de seguretat local',
      backupDesc: 'Descarrega totes les dades en un fitxer JSON o restaura una còpia anterior.',
      exportJson: 'Exportar còpia (.json)',
      importJson: 'Importar còpia (.json)',
      importSuccess: 'Còpia de seguretat restaurada correctament.',
      importError: 'El fitxer seleccionat no és una còpia vàlida de Kooki.',
      githubTitle: 'Sincronització entre dispositius (GitHub)',
      githubDesc: 'Fes servir un Personal Access Token de GitHub amb permís "gist". Es desa només en aquest navegador.',
      githubTokenLabel: 'Personal Access Token (PAT)',
      githubTokenPlaceholder: 'ghp_xxxxxxxxxxxx...',
      githubGistLabel: "ID del Gist (s'omple sol en pujar per primera vegada)",
      githubGistPlaceholder: 'Ex: a1b2c3d4e5f6...',
      uploadGithub: 'Pujar a GitHub',
      downloadGithub: 'Descarregar des de GitHub',
      githubUploadOk: 'Dades pujades al teu Gist privat de GitHub.',
      githubDownloadOk: 'Dades descarregades i sincronitzades des de GitHub.',
      githubMissingToken: 'Introdueix primer el teu Token de GitHub.',
      githubMissingGist: "Introdueix l'ID del Gist per poder descarregar les dades.",
      aiTitle: 'Bot de IA nutricional (Google Gemini)',
      aiDesc: 'Enganxa la teva API Key gratuïta de Google AI Studio per calcular calories i macros automàticament a les receptes.',
      aiKeyLabel: 'API Key de Gemini',
      aiKeyPlaceholder: 'AIzaSy...',
      aiKeyHint: "Es desa només en aquest navegador i mai s'inclou a les còpies de seguretat.",
    },
  },
  en: {
    appSubtitle: 'Meal Planner',
    tabs: {
      planner: 'Planner',
      recipes: 'Recipes',
      shopping: 'Shopping',
      pantry: 'Pantry',
      settings: 'Settings',
    },
    actions: {
      print: 'Print',
      pdf: 'PDF',
      add: 'Add',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      back: 'Back',
    },
    meals: {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      snack: 'Snack',
      dinner: 'Dinner',
    },
    days: {
      0: 'Sunday',
      1: 'Monday',
      2: 'Tuesday',
      3: 'Wednesday',
      4: 'Thursday',
      5: 'Friday',
      6: 'Saturday',
    },
    recipes: {
      title: 'Recipes',
      newRecipe: 'New recipe',
      editRecipe: 'Edit recipe',
      searchPlaceholder: 'Search recipe by name or ingredient...',
      allCategories: 'All categories',
      emptyState: 'No recipes yet. Click "New recipe" to add your first one!',
      confirmDelete: 'Are you sure you want to delete this recipe?',
      fields: {
        title: 'Recipe title',
        description: 'Description',
        servings: 'Servings',
        prepTime: 'Prep time',
        image: 'Recipe image',
        uploadImage: 'Upload photo',
        removeImage: 'Remove photo',
        ingredients: 'Ingredients',
        ingredientName: 'E.g. Flour, Tomato, Chicken...',
        quantity: 'Qty',
        unit: 'Unit',
        addIngredient: 'Add ingredient',
        newUnitPlaceholder: 'New unit (e.g. ml, tbsp)',
        steps: 'Step-by-step instructions',
        stepLabel: 'Step',
        addStep: 'Add step',
        categories: 'Categories',
        newCategoryPlaceholder: 'New category...',
        nutrition: 'Nutrition info (per serving)',
        calories: 'Calories (kcal)',
        carbs: 'Carbs (g)',
        protein: 'Protein (g)',
        fat: 'Fat (g)',
        fiber: 'Fiber (g)',
        sugar: 'Sugar (g)',
        calculateAi: 'Calculate with AI',
        calculatingAi: 'Calculating...',
        aiMissingKey: 'Set your Gemini API Key first in the Settings tab.',
        aiNoIngredients: 'Add at least one ingredient before calculating.',
        aiSuccess: 'Nutrition values calculated with AI. Feel free to adjust them.',
        aiError: 'Could not calculate with AI. Check your connection or API Key.',
      },
    },
    planner: {
      title: 'Meal Planner',
      activePlan: 'Active combination',
      newPlan: 'New',
      duplicatePlan: 'Duplicate',
      renamePlan: 'Rename',
      deletePlan: 'Delete',
      sendToShopping: 'Send ingredients to Shopping',
      sentToShoppingMsg: 'ingredients added to the Shopping list.',
      noIngredientsMsg: 'No recipes with ingredients assigned in this plan.',
      newPlanPrompt: 'Name for the new combination (e.g. Week 2, Light menu):',
      renamePlanPrompt: 'New name for this combination:',
      confirmDeletePlan: 'Are you sure you want to delete this menu combination?',
      emptySlot: 'Add meal...',
      modalTitle: 'Assign meal',
      chooseRecipe: 'Choose a saved recipe',
      noRecipesYet: 'No saved recipes yet. You can type a custom dish below.',
      orCustomDish: 'Or type a custom dish',
      customDishPlaceholder: 'E.g. Toast with tomato and coffee...',
      clearSlot: 'Clear slot',
      copySuffix: '(copy)',
    },
    shopping: {
      title: 'Shopping List',
      productPlaceholder: 'Product (e.g. Milk, Tomatoes...)',
      quantityPlaceholder: 'Quantity (optional)',
      categoryLabel: 'Category',
      newCategoryPlaceholder: 'New shopping category...',
      moveCheckedToPantry: 'Move checked to Pantry',
      clearChecked: 'Clear checked',
      movedToPantryMsg: 'items moved to Pantry.',
      emptyState: 'Your shopping list is empty. Add your first item above.',
      pendingCount: 'pending',
    },
    pantry: {
      title: 'Pantry',
      productPlaceholder: 'Product or food item...',
      quantityLabel: 'Quantity',
      minQuantityLabel: 'Low stock alert',
      searchPlaceholder: 'Search in pantry...',
      allCategories: 'All categories',
      emptyState: 'Your pantry is empty. Add products to track your stock.',
      outOfStock: 'Out of stock',
      lowStock: 'Low stock',
      sendToShopping: 'Add to Shopping',
      sentToShoppingMsg: 'added to Shopping list.',
    },
    settings: {
      title: 'Settings',
      generalTitle: 'General preferences',
      language: 'Language',
      firstDay: 'First day of the week',
      calendar: 'Calendar',
      calendars: {
        gregory: 'Gregorian',
        islamic: 'Islamic',
        persian: 'Persian',
      },
      dateFormat: 'Date format',
      timeFormat: 'Time format',
      theme: 'Appearance',
      lightMode: 'Light',
      darkMode: 'Dark',
      previewLabel: 'Date & time preview',
      backupTitle: 'Local backup',
      backupDesc: 'Download all your data as a JSON file or restore a previous backup.',
      exportJson: 'Export backup (.json)',
      importJson: 'Import backup (.json)',
      importSuccess: 'Backup restored successfully.',
      importError: 'The selected file is not a valid Kooki backup.',
      githubTitle: 'Cross-device sync (GitHub)',
      githubDesc: 'Use a GitHub Personal Access Token with "gist" scope. Stored only in this browser.',
      githubTokenLabel: 'Personal Access Token (PAT)',
      githubTokenPlaceholder: 'ghp_xxxxxxxxxxxx...',
      githubGistLabel: 'Gist ID (auto-filled on first upload)',
      githubGistPlaceholder: 'E.g. a1b2c3d4e5f6...',
      uploadGithub: 'Upload to GitHub',
      downloadGithub: 'Download from GitHub',
      githubUploadOk: 'Data uploaded to your private GitHub Gist.',
      githubDownloadOk: 'Data downloaded and synced from GitHub.',
      githubMissingToken: 'Enter your GitHub Token first.',
      githubMissingGist: 'Enter the Gist ID to download your data.',
      aiTitle: 'AI Nutrition Bot (Google Gemini)',
      aiDesc: 'Paste your free Google AI Studio API Key to automatically calculate calories and macros for your recipes.',
      aiKeyLabel: 'Gemini API Key',
      aiKeyPlaceholder: 'AIzaSy...',
      aiKeyHint: 'Stored only in this browser and never included in backups.',
    },
  },
};