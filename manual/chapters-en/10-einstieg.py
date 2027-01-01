# Part A of the user guide: einfuehrung, neu, schnellstart, oberflaeche, anlegen, liste
# expects: kap(), bild(), zwei(); the generator replaces the placeholders §NAME§, §DATEI§, §GESTALTUNGEN§

kap('einfuehrung', 'The studio turns your content into animated graphics in a consistent design', '''
<p>§SATZNAME§ is a single HTML file. You open <code>§DATEI§</code> in your browser with a double-click: no installation, no server and no network connection. The studio does not access the network. In it, you build charts, diagrams, explainer graphics, situation reports and decision papers, animate them step by step and export them as PowerPoint with animation, PDF, SVG, PNG, video, GIF, draw.io, Excel, CSV or as an interactive HTML file. The interface and the graphics are available in German and English.</p>
<p>The division of work is clear: <b>You provide the content</b> (key message, text, numbers, structure), on your own or with an AI assistant through the “p&amp;c” bridge. <b>The studio takes care of design, layout, animation, checks and export</b> according to the rules of the chosen design. You don’t have to draw or align anything.</p>
<h3>Who this guide is for</h3>
<ul>
<li><b>Beginners</b> start with the <a href="#schnellstart">Quick start</a> and the chapter <a href="#oberflaeche">Interface</a>.</li>
<li><b>Authors</b> create graphics, maintain content and export it: from <a href="#anlegen">Creating graphics</a> through <a href="#inhalt">Content</a>, <a href="#daten">Data</a>, <a href="#animation">Animation</a> and <a href="#pruefung">Check</a> to <a href="#export">Export</a>.</li>
<li><b>If you work with an AI assistant</b>, you have content created through <a href="#pc">p&amp;c</a> and check it before you import it.</li>
<li><b>If you need graphics in English</b>, you’ll find how to switch languages in the chapter <a href="#sprache">Language</a>.</li>
<li><b>Recipients</b> of an interactive file use or change it without the studio: <a href="#empfaenger">Recipients</a>.</li>
<li><b>Administrators</b> build, test and distribute the application: <a href="#betrieb">Operations</a>.</li>
</ul>
<h3>Key terms</h3>
<div class="tab"><table><tbody>
<tr><td><b>Project</b></td><td>All graphics in a studio file, with project title, classification, design, graphics language, saved versions and your own building blocks. The project is saved in the studio file itself.</td></tr>
<tr><td><b>Graphic</b></td><td>One visualization with action title, subtitle, source, content, a data table (for charts), steps and additional elements.</td></tr>
<tr><td><b>Module</b></td><td>The type of visualization of a graphic, for example “Grouped and stacked columns”, “System context and containers (C4)” or “Risk heat map 5×5”. There are 292 modules in thirteen groups, organized by purpose: What should the graphic show? The full list is in the chapter <a href="#module">Modules</a>.</td></tr>
<tr><td><b>Template</b></td><td>A module with sample content in the module library. A new graphic is created from it.</td></tr>
<tr><td><b>Project template</b></td><td>A set of related graphics with sample content, such as “Monthly situation report” or “Resolution paper with rationale”. There are 27 project templates, and you can combine them.</td></tr>
<tr><td><b>Building block</b></td><td>A graphic of your own, with content, saved in the project. You insert it again like a template.</td></tr>
<tr><td><b>Step</b></td><td>A state of the animation. Each step shows one idea and can have a caption.</td></tr>
<tr><td><b>Animation plan</b></td><td>How a module builds up, for example “One step per series”, “Level by level” or “Everything at once”. You choose it in the “Steps” tab.</td></tr>
<tr><td><b>Period</b></td><td>A point in time in the data, such as a month or quarter, in a column of the type “Period”. The time slider plays several periods one after the other.</td></tr>
<tr><td><b>Free scene</b></td><td>A visualization described in the scene language, for when no module fits (module “Free scene (scene language)”). p&amp;c can deliver a free scene directly.</td></tr>
<tr><td><b>Additional element</b></td><td>Text, callout, rectangle, highlight, circle, line, arrow or icon that you place on the graphic from the insert bar.</td></tr>
<tr><td><b>Design</b></td><td>The colors, fonts and icons of the graphics. It applies to the whole project. Settings and dialogs call it “Design” (in the German interface, only the “Choose icon” dialog still says “Gestaltungen”). Included are §GESTALTUNGEN§. You create your own designs from color codes, a PowerPoint template or a logo (<a href="#gestaltung">Design</a>).</td></tr>
<tr><td><b>Graphics language</b></td><td>The language of labels and sample content, including the number format (1.234,5 in German or 1,234.5 in English). It belongs to the project, and you can choose it separately from the interface language (<a href="#sprache">Language</a>).</td></tr>
</tbody></table></div>
<div class="box"><b>Requirements:</b> a current browser on a computer. The studio runs in Chrome and Edge, in Firefox from version 113 and in Safari from version 16.4. Two features depend on the browser:
<ul>
<li><b>Saving to the same file</b> works only in Chrome and Edge. Firefox and Safari save a new file to the Downloads folder when you save. Continue with that file from then on.</li>
<li><b>MP4 video</b> is created by Chrome and Edge. If a browser can’t create H.264 video, the studio tells you. Choose WebM instead.</li>
</ul>
Working is most comfortable in a window about 1,400 pixels wide or wider. The chapter <a href="#oberflaeche">Interface</a> describes how the interface behaves on smaller screens.</div>
''')

kap('neu', 'Version §VERSION§ brings together 292 forms, slides made of several parts and a connection to your AI application', '''
<p>This guide describes version §VERSION§. The table shows the main areas at a glance. The last column leads to the chapter with the details.</p>
<div class="tab"><table><thead><tr><th>Area</th><th>What the studio offers</th><th>Chapter</th></tr></thead><tbody>
<tr><td>292 forms</td><td>292 forms in thirteen groups, from bar charts to candlesticks with moving averages, a ranking race, a Marey chart, a Nightingale rose, network analysis, a circle cartogram, flows between places and a 24-hour clock. Each form runs its own analysis and writes a key sentence from it.</td><td><a href="#module">Modules</a></td></tr>
<tr><td>Slides made of several parts</td><td>A slide with a shared action title splits its area into two to four fields. Each field holds a graphic or a text block. The formats “Half slide”, “Two thirds”, “One third”, “Half slide, landscape” and “Quarter” let a graphic fill only part of the slide.</td><td><a href="#direkt">Directly on the graphic</a>, <a href="#grafik">Graphic</a></td></tr>
<tr><td>New project</td><td>“New project …” in the “More options” menu starts with a form, with p&amp;c or from project templates and replaces the existing graphics in one undo step. Design, building blocks and versions stay. The p&amp;c import offers “Apply as new project” for this.</td><td><a href="#anlegen">Creating graphics</a>, <a href="#pc">p&amp;c</a></td></tr>
<tr><td>AI connection</td><td>With p&amp;c, any chat assistant fills graphics with content. An AI application such as Claude creates, changes, checks and exports graphics through a local MCP server or as a browser agent. Every change is visible in the studio and can be undone. The storyline plans a deck slide by slide.</td><td><a href="#pc">p&amp;c</a>, <a href="#projekt">More options, storyline</a></td></tr>
<tr><td>Working together</td><td>Several people change the same presentation. When you save or merge a second file, the studio brings both states together. With a server in your own organization, everyone works at the same time in a session.</td><td><a href="#gemeinsam">Working together</a></td></tr>
<tr><td>Areas to keep clear</td><td>Areas for a logo, page number or note can be set in the design and overridden per graphic. The check reports content that reaches into them.</td><td><a href="#gestaltung">Designs</a>, <a href="#pruefung">Check</a></td></tr>
<tr><td>Check</td><td>The check reports, among other things, low contrast, text that is too small, text overflow (also in the boxes of free scenes), inconsistent number formats and titles without a message. Graphics marked as an assumption get a hint to back the values before passing them on.</td><td><a href="#pruefung">Check</a></td></tr>
<tr><td>German and English</td><td>The interface, graphics, number formats and guide are available in German and English. You can switch the interface and the graphics separately.</td><td><a href="#sprache">German and English</a></td></tr>
<tr><td>Export</td><td>PowerPoint with animation or Morph, PDF, SVG, PNG, video, GIF, draw.io, Excel and interactive HTML. The PowerPoint dialog shows the number of slides in advance. The delivery includes the user guide and quick guide in both languages, sample exports and the p&amp;c files.</td><td><a href="#export">Exporting</a></td></tr>
</tbody></table></div>
''')

kap('schnellstart', 'Your first animated graphic is ready in ten minutes', '''
<ol class="schritte">
<li><b>Open the studio.</b> Double-click <code>§DATEI§</code>. The first time you open it, the “Urban mobility sample project” appears with ten graphics. You open four more sample projects (climate and energy, IT strategy, state election, technology) in the “More options” menu under “Sample projects …”. For a project of your own, open the “More options” menu at the top right (three dots), choose “Project templates …”, select “New project (replaces the current one)”, check a template and click “New project with … graphics”. At the very bottom of the dialog, “Empty project” starts with an empty column chart.</li>
<li><b>Create a new graphic.</b> “New” in the header opens the module library. Choose a group, such as “Numbers and trends”, and click a module, for example “Grouped and stacked columns”. The “With sample content” switch is on and fills the graphic in advance, so you can see how it is meant to work.</li>
<li><b>Write your key message.</b> Click the title in the graphic and write the key message as a full sentence: What should the viewer take away? <kbd>Tab</kbd> jumps to the next text, <kbd>Enter</kbd> applies, <kbd>Esc</kbd> discards. The subtitle states what is shown, with unit and time period. Enter the source. You’ll find the same fields on the right in the “Content” tab.</li>
<li><b>Replace the sample spots.</b> Text that still comes from the sample has a dashed underline. The button above the graphic, such as “0 of 24 · Next spot”, counts the spots you have already adjusted and jumps to the next one.</li>
<li><b>Import your data.</b> Select the range in Excel, copy it and press <kbd>Ctrl</kbd>+<kbd>V</kbd> in the studio while no input field is active. The studio shows a preview in the “Paste” dialog. “Apply” inserts the values. Alternatively, paste the values in the “Data” tab or choose “Load file (Excel, CSV)” there.</li>
<li><b>Watch the animation.</b> Click “Play” in the playback bar below the graphic, or go through it step by step with <kbd>→</kbd>. In the “Steps” tab, you choose the animation plan and add captions.</li>
<li><b>Check.</b> “Check” in the header opens the “Check” tab with the findings. The number on the button tells you how many there are.</li>
<li><b>Export.</b> Click “Export” and choose a format, for example PowerPoint or interactive HTML.</li>
<li><b>Save.</b> “Save” or <kbd>Ctrl</kbd>+<kbd>S</kbd> writes your work to the studio file itself. In Chrome and Edge, choose the file you opened the first time you save and allow writing. After that, the studio saves there without asking. Firefox and Safari save a new file to the Downloads folder. Everything is back the next time you open the file.</li>
<li><b>Automatic backup.</b> The studio also keeps your work in the browser of this device. After a crash or if you close the tab by mistake, it offers to restore them the next time you open the same file. If several windows were open, you can choose between all of their states; the ones you do not choose stay backed up. After you save, the backup stays until the studio finds your work in the file the next time you open it. If someone saved at the same moment and some of your work is missing, it offers to merge it. The studio deletes backups older than 30 days the next time you open it. On shared computers, turn it off in the “More options” menu. It does not replace saving.</li>
</ol>
<div class="box"><b>Don’t worry about mistakes:</b> <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes any step, and <kbd>Ctrl</kbd>+<kbd>Y</kbd> redoes it. After larger changes, messages at the bottom offer an “Undo” button. “Quick guide” in the “More options” menu shows the most important keyboard shortcuts.</div>
''')

kap('oberflaeche', 'The interface has twelve areas that are always arranged the same way', bild('01-uebersicht-nr', 'Studio with numbered areas', cap='The studio with the moving bubbles from the “Urban mobility” sample project in the third step') + '''
<div class="tab"><table><thead><tr><th>No.</th><th>Area</th><th>What it’s for</th></tr></thead><tbody>
<tr><td>1</td><td>Project title</td><td>On the left, the name and version of the studio, next to it the title of the project. Click the title to change it. <kbd>Enter</kbd> applies. A colored dot in front of the title shows unsaved changes.</td></tr>
<tr><td>2</td><td>New and p&amp;c</td><td>“New” opens the module library (<a href="#anlegen">Creating graphics</a>). “p&amp;c” opens the AI bridge for briefs and for importing responses (<a href="#pc">p&amp;c</a>).</td></tr>
<tr><td>3</td><td>Undo and Redo</td><td>Undoes the last step or redoes it (<kbd>Ctrl</kbd>+<kbd>Z</kbd>, <kbd>Ctrl</kbd>+<kbd>Y</kbd>).</td></tr>
<tr><td>4</td><td>View and design</td><td>“View” shows and hides panels (see below). The design button shows the color stripes and name of the current design. Its menu chooses the design for the whole project and creates your own (<a href="#gestaltung">Design</a>).</td></tr>
<tr><td>5</td><td>Check</td><td>The number tells you how many findings the check has. A click opens the “Check” tab (<a href="#pruefung">Check</a>).</td></tr>
<tr><td>6</td><td>Export, Present, Save</td><td>Export dialog (<a href="#export">Export</a>), presentation mode with <kbd>F5</kbd> (<a href="#praesentieren">Presenting</a>) and saving to the studio file with <kbd>Ctrl</kbd>+<kbd>S</kbd> (<a href="#projekt">Project</a>).</td></tr>
<tr><td>7</td><td>Language and more options</td><td>The language button shows the code of the interface language (DE or EN) and switches the interface and the graphics (<a href="#sprache">Language</a>). The menu with the three dots contains “Project templates …”, “Edit multiple graphics …”, “Project settings”, “Versions”, export and import as JSON, “Import from another studio file”, “Save as …”, “Create sample catalog” and the “Quick guide” (<a href="#projekt">Project</a>).</td></tr>
<tr><td>8</td><td>Graphics list</td><td>All graphics in the project with preview and number. A click selects, dragging reorders, “Select” starts multiple selection. “New graphic” at the bottom creates another one (<a href="#liste">Graphics list</a>).</td></tr>
<tr><td>9</td><td>Insert bar</td><td>On the left, the additional elements text, callout, rectangle, highlight, circle, line, arrow and icon (<a href="#element">Element</a>). On the right, “Data” for the data sheet below the graphic, “Other form” for the same content in another visualization, the button for the command palette (<kbd>Ctrl</kbd>+<kbd>K</kbd>, <a href="#direkt">Directly on the graphic</a>), “Scroll version” (<a href="#praesentieren">Presenting</a>) and two buttons that hide and show the graphics list and the properties.</td></tr>
<tr><td>10</td><td>Stage</td><td>The graphic in the current step. Click a text or a number to change it in place. Click another element to get a bar with actions on it. Drag to move (<a href="#direkt">Directly on the graphic</a>). At the top left above the graphic, a button counts the sample spots you have already replaced.</td></tr>
<tr><td>11</td><td>Playback bar</td><td>To the start, previous step, “Play”, next step, to the end; step chips to jump directly; pace and “Loop”, and for data with several periods the choice between “Steps” and “Time slider”. Below it, the timeline and the caption of the current step (<a href="#animation">Animation</a>).</td></tr>
<tr><td>12</td><td>Properties</td><td>The tabs “Content”, “Data”, “Steps”, “Element”, “Graphic” and “Check”. This is where you maintain everything that makes up the graphic. “Data” appears only for modules with a data table (<a href="#inhalt">Content</a>, <a href="#daten">Data</a>, <a href="#animation">Animation</a>, <a href="#element">Element</a>, <a href="#grafik">Graphic</a>).</td></tr>
</tbody></table></div>
<h3>Show and hide panels with the “View” menu</h3>
''' + zwei(bild('02-ansicht-menu', 'View menu', breite=700, cap='“View” menu: check marks show the visible panels', klasse='schmal'), '''<div>
<p>“View” in the header opens a menu with six panels. A click shows or hides a panel, and a check mark shows what is visible:</p>
<ul>
<li><b>Graphics list:</b> the list of all graphics on the left</li>
<li><b>Properties:</b> the tabs “Content”, “Data”, “Steps”, “Element”, “Graphic” and “Check” on the right</li>
<li><b>Insert bar:</b> additional elements and scroll version above the stage</li>
<li><b>Playback bar:</b> playback and steps below the stage</li>
<li><b>Timeline:</b> the slider in the playback bar</li>
<li><b>Caption:</b> the text of the current step</li>
</ul>
<p>“Show all” restores everything, and “Stage only” hides all six panels. The header always stays visible, so the menu is always within reach. The stage uses the space that becomes free. The setting is saved with the file.</p>
</div>''') + '''
<h3>On smaller screens</h3>
<ul>
<li>Up to a window width of 1,500 pixels, the insert bar shows only icons.</li>
<li>Up to 1,360 pixels, the header also shows only icons, except for “Save”. The graphics list and the properties get narrower.</li>
<li>Up to 1,100 pixels, the name and version of the studio disappear from the header, and “Select” above the graphics list becomes an icon.</li>
<li>Up to 760 pixels, that is, on a smartphone or a narrow tablet, the areas are stacked: header, insert bar, stage, playback bar, properties. The graphics list is then hidden. To switch to another graphic, use the command palette with the command “Go to …”.</li>
</ul>
<p>When you hover over an icon button, it shows its name. For more space, hide panels with “View”.</p>
<h3>With the keyboard</h3>
<p>The first press of <kbd>Tab</kbd> shows the skip links “Skip to graphic” and “Skip to properties”. After that, the focus moves in this order: header, graphics list, insert bar, stage, playback bar, properties.</p>
<ul>
<li><b>Menus:</b> <kbd>↑</kbd> and <kbd>↓</kbd> select an item, <kbd>Home</kbd> and <kbd>End</kbd> jump to the start or the end, <kbd>Enter</kbd> runs it, <kbd>Esc</kbd> or <kbd>Tab</kbd> closes the menu.</li>
<li><b>Dialogs:</b> The focus stays in the dialog, and <kbd>Tab</kbd> cycles around. <kbd>Esc</kbd> closes the topmost dialog, and the focus returns to where you started.</li>
<li><b>Graphics list and module library:</b> The chapters <a href="#liste">Graphics list</a> and <a href="#anlegen">Creating graphics</a> describe how to select and reorder there with the keyboard.</li>
</ul>
<p>Keyboard shortcuts don’t work while you are typing in an input field or a dialog is open. <kbd>Ctrl</kbd>+<kbd>S</kbd> always saves. All shortcuts are listed in the chapter <a href="#tasten">Keyboard shortcuts</a>.</p>
''')

kap('anlegen', 'New graphics come from the module library, your own building blocks or project templates', bild('03-galerie', 'New graphic dialog', cap='The module library with groups, search, the “With sample content” switch and a preview of each template') + '''
<h3>Create a graphic from the module library</h3>
<p>“New” in the header, “New graphic” below the graphics list or the command “New graphic” in the command palette opens the “New graphic” dialog. Each card shows a template with preview, module name and short description. A click on the card creates the graphic right away after the current graphic and selects it.</p>
<ul>
<li><b>Groups:</b> The buttons at the top filter by the thirteen groups. The number in parentheses is the number of modules in the group, and “All (292)” shows the whole library. The “Building blocks” group appears as soon as the project contains building blocks.</li>
<li><b>Search:</b> The “Search all groups” field finds modules by name, short description and key (the internal short name, such as <code>saeulen</code>), as well as your own building blocks. As soon as you type the first character, it searches the whole library and selects “All”. The number in parentheses on each group button now shows the matches in that group, and groups without matches are dashed. A click on a group narrows the matches down to it. If nothing matches in the selected group, the dialog tells you the number of matches under “All”, for example: No template in “Shares and composition” matches “line”; “All” has 33 matches. If you clear the search field under “All”, the previous group applies again.</li>
<li><b>With sample content:</b> When it is on (the default), the new graphic takes over the text, data and steps of the sample. You only overwrite what doesn’t fit. The tag is then usually set to “Sample values”. Change it in the “Content” tab as soon as verified numbers are in it. When it is off, the graphic is created without sample text and without data rows, with the tag “none”.</li>
<li><b>Change visualization:</b> To change the visualization of an existing graphic, use “Change” in the “Graphic” tab. The dialog is then called “Change visualization” and allows only one choice. Instead of “With sample content”, it has the switch “Use sample content (replaces title and content)”, which is off. This way, the graphic takes its titles, text and values into the new visualization (details in the chapter <a href="#grafik">Graphic</a>). When the switch is on, the sample of the new module replaces the graphic completely. In both cases, the message “Now as …” offers “Undo”. “Other form” in the insert bar also shows the same content in other suitable visualizations (<a href="#daten">Data</a>).</li>
</ul>
<div class="box"><b>Which module fits?</b> Ask what the graphic should show. The groups are named after that. Change over time: “Numbers and trends”. Comparison and ranking: “Comparisons and rankings”. Share and bridge: “Shares and composition”. Distribution, spread and relationship: “Distributions and relationships”. Architecture, organization and networks: “Structures and architectures”. Process and explanation: “Processes and explanations”. Dates and progress: “Plans and projects”. Risks and controls: “Risk and control”. Options, assessment and decision: “Deciding and prioritizing”. Argument and strategy: “Strategy and argumentation”. Production, maintenance and suppliers: “Operations and supply chain”. Emissions, energy and climate risks: “Sustainability and energy”. Several graphics on one surface or a free visualization: “Compose and design freely”. All modules with a short description are listed in the chapter <a href="#module">Modules</a>.</div>
<h3>Create several graphics at once</h3>
''' + bild('04-galerie-mehrfach', 'Multiple selection in the module library', cap='Three templates selected: the numbers show the order, and a button at the bottom creates them all together') + '''
<p>You can select several templates and create them in one go:</p>
<ul>
<li><b>“Select multiple”</b> at the top right of the dialog turns on multiple selection. After that, every click selects or deselects a card.</li>
<li><b><kbd>Ctrl</kbd>+click</b> selects a card without turning on the mode. As soon as something is selected, a simple click also toggles the selection. When you hover over a card, a checkbox appears at its top left, which also selects it.</li>
<li><b><kbd>Shift</kbd>+click</b> selects all cards between the last one you clicked and this one, in the visible order.</li>
<li><b>Keyboard:</b> The arrow keys move the focus between the cards, <kbd>Space</kbd> selects or deselects (with <kbd>Shift</kbd>, a range), <kbd>Ctrl</kbd>+<kbd>A</kbd> selects all visible cards, and <kbd>Enter</kbd> creates the focused template as long as nothing is selected.</li>
</ul>
<p>Selected cards have a number. The graphics are created in this order. The selection stays when you switch groups or search, and the group buttons show how many templates in them are selected. You can include your own building blocks in the selection. At the bottom, the dialog shows the number of selected templates, “Clear selection” empties the selection, and a button such as “Add 3 graphics” creates them all after the current graphic. This is a single undo step, and the message offers “Undo”. If a situation report is among them, its tiles first show the graphics created along with it.</p>
<p>While templates are selected, the first <kbd>Esc</kbd> clears the selection and only the second one closes the dialog. A click outside the dialog doesn’t close it then. This way, you don’t lose a selection by accident.</p>
<h3>Save and reuse your own building blocks</h3>
''' + bild('06-bausteine', 'Building blocks in the module library', cap='Module library, “Building blocks” group; the trash icon removes a building block') + '''
<ol>
<li>Set up the graphic the way you want to reuse it, such as the monthly key figures.</li>
<li>In the “Graphic” tab, click “Save as building block”, enter a name (the title is suggested) and confirm with “Save”.</li>
<li>The building block appears in the module library in the “Building blocks” group and in every search it matches. A click inserts a copy with all content, data, steps and adjustments. The “With sample content” switch doesn’t matter here.</li>
<li>The trash icon on the card removes the building block without asking. The message “Building block ‘…’ removed” offers “Undo” and brings it back, even while the dialog is open. As long as the message is shown, <kbd>Ctrl</kbd>+<kbd>Z</kbd> works there as well.</li>
</ol>
<p>Building blocks live in the project and are saved with the file. If you distribute a studio file with building blocks, everyone has the same templates. A new project from a project template keeps the building blocks. If the graphics language changes, unchanged sample text in the building blocks changes along with it. Building blocks are not included in recipient exports.</p>
<h3>Create related graphics with project templates</h3>
''' + bild('05-projektvorlagen', 'Project templates dialog', cap='Project templates: two templates chosen, one graphic deselected in one of them') + '''
<p>A project template bundles graphics that belong together, with sample content. You open the dialog in the “More options” menu (three dots at the top right) with “Project templates …”.</p>
<ol class="schritte">
<li><b>Choose the destination.</b> “Add to the current project” (the default) creates the graphics after the current graphic, in the language of the project. Existing graphics stay. “New project (replaces the current one)” starts a new project in the interface language. The project settings other than title and language are kept: design, your own designs, building blocks, abbreviations, classification including the note in the footer, and author, plus the saved versions. The new project is named after the template, or “New graphics project” if there are several templates.</li>
<li><b>Choose templates.</b> Check one or more templates. On the right, you see how many graphics each one contains.</li>
<li><b>Deselect graphics.</b> “Choose graphics” expands the graphics of a template. Uncheck everything you don’t need. The template then shows something like “5 of 6”, and its check mark is only half set.</li>
<li><b>Create.</b> At the bottom, you see how many graphics will be created from how many templates. Depending on the destination, the button says something like “Add 10 graphics” or “New project with 10 graphics”. Both are one undo step, and the message offers “Undo”.</li>
</ol>
<p>“Empty project” below the list immediately replaces the current project with an empty column chart. “Undo” reverses this too. The “Monthly situation report” template also contains a situation report built from the chosen graphics. If you deselect its tile graphics, the situation report shows other chosen graphics.</p>
<p>The graphics from project templates are filled with sample values and tagged accordingly. Replace titles, numbers and sources, or have an AI assistant fill them from your material (<a href="#pc">p&amp;c</a>).</p>
<div class="tab"><table><thead><tr><th>Project template</th><th>Graphics</th><th>Contents</th></tr></thead><tbody>
<tr><td><b>Monthly situation report</b></td><td>6</td><td>KPI tiles with sparkline; Status list with traffic lights; Target achievement with progress; Risk heat map 5×5; Line with target and threshold; plus a situation report from metrics, status and target achievement</td></tr>
<tr><td><b>Architecture review</b></td><td>5</td><td>System context and containers (C4); Data flow with trust boundaries; Network zones and segmentation; Attack and privilege paths; Layer model (defense in depth)</td></tr>
<tr><td><b>Incident report</b></td><td>5</td><td>Incident timeline; Attack sequence in two lanes; Event tree; KPI tiles with sparkline; Status list with traffic lights</td></tr>
<tr><td><b>Decision paper</b></td><td>5</td><td>Bridge from start to end value (waterfall); 2×2 matrix with positions; Decision tree with expected values; Loss distribution with and without a measure; Filter funnel with knockout criteria</td></tr>
<tr><td><b>Board paper</b></td><td>6</td><td>Management summary with key messages; Key message with reasoning (pyramid); Option assessment with Harvey balls; Business case with payback; Implementation plan with workstreams and milestones; Decision paper on one page</td></tr>
<tr><td><b>Architecture board</b></td><td>6</td><td>Issue tree with hypotheses; Capability map with maturity gap; Application portfolio by TIME; Target architecture with type of change; Migration waves to the target platform; Technology standards by lifecycle</td></tr>
<tr><td><b>Strategy project</b></td><td>8</td><td>Strategy cascade (where to play, how to win); Three horizons of growth; Profit distribution along the value chain (profit pool); Growth-share matrix with movement; Prioritization by benefit and feasibility; Value ramp per lever up to the target; Spans of control and layers; Target operating model today and tomorrow</td></tr>
<tr><td><b>Steering committee</b></td><td>6</td><td>Program status across all projects; Earned value analysis with forecast; Milestone trend analysis; Network diagram with critical path; Risk appetite, tolerance and capacity; Causes, barriers and consequences (bowtie)</td></tr>
<tr><td><b>Data analysis</b></td><td>6</td><td>Pareto analysis with ABC classes; Control chart with action limits; Cohort analysis with trend curves; Correlation matrix of metrics; Estimates with confidence intervals; Efficient frontier of cost and benefit</td></tr>
<tr><td><b>Strategy retreat</b></td><td>6</td><td>Strategy house with vision, pillars and foundation; Five competitive forces; 3 × 3 portfolio matrix with target state; Value curve compared with competitors; Maturity, actual and target, per dimension; Stakeholder map by influence and stance</td></tr>
<tr><td><b>Explanation and training</b></td><td>5</td><td>Principle diagram step by step; Before and after with slider; Visible and hidden (iceberg); Formula worked step by step; Free scene (scene language)</td></tr>
<tr><td><b>Data landscape</b></td><td>8</td><td>Data landscape with contour lines (topo); Point density as hexagonal grid; Distribution shape by group (violin); Individual values by group (beeswarm); Concentration (Lorenz curve with Gini); Pairwise relationships (scatterplot matrix); Three shares in a triangle (ternary plot); Relationship with trend line and residuals</td></tr>
<tr><td><b>Trends in detail</b></td><td>10</td><td>Many trends compactly (horizon chart); Annual cycle in a circle (radial line); Two trends with difference area; Indexed trend (base 100); Step chart; Trend with range and mean; Daily and weekly profile (hour × weekday); Target achievement as a gauge; Several attributes per option (parallel coordinates); Values as a dot matrix (size per column)</td></tr>
<tr><td><b>Networks and relationships</b></td><td>8</td><td>Network topology with zones; Relationships in a circle (chord); Hierarchy in a circle (radial tree); Connections as arcs (arc diagram); Movement between groups (alluvial); Groups as circle packing; Hierarchy as layered strips (icicle); Shares as a ring with key figure (donut)</td></tr>
<tr><td><b>Management and assessment</b></td><td>9</td><td>Status over time per topic (RAG band); Age of open items by class; Burn-down with ideal line and forecast; Cumulative flow of work (CFD); Weighted scoring model; Balanced scorecard with four perspectives; Pros and cons as a scale; Cycle in steps; Ranking as radial bars</td></tr>
<tr><td><b>Insights with finesse</b></td><td>15</td><td>Topics over time (streamgraph); Return by year of purchase and sale (return triangle); Intersections of many groups (UpSet); Conversion funnel with drop-off rates; Balance sheet structure (assets and capital); Uncertainty as dots (quantile dot plot); Retention by group (survival curve); Path of two metrics over time (connected scatter); Ordered color matrix with cluster tree (cluster heatmap); Values by region as a tile map; Causes of a problem (fishbone); Value stream with processing and waiting times; Lead times of individual cases (scatter plot); Fault tree with AND and OR gates; Value chain by evolution (Wardley map)</td></tr>
<tr><td><b>Evidence and uncertainty</b></td><td>8</td><td>Possible outcomes in sequence (hypothetical outcome plots); Difference between two groups with estimation interval (Gardner-Altman); Studies at a glance (forest plot); Simulated paths with threshold (Monte Carlo); Forecast accuracy (calibration); Model performance with threshold (ROC curve); A/B test result; Probability as natural frequencies (icon array)</td></tr>
<tr><td><b>Product and growth</b></td><td>8</td><td>The same values in four forms (shape shift); Performance per watt compared (performance curve); Adoption over time (S-curve); Features by impact on satisfaction (Kano model); Break-even point; Revenue by customer cohort (cohort layers); Growth accounting (new, expansion, contraction, churn); Moving bubbles over time</td></tr>
<tr><td><b>Explaining and deciding</b></td><td>14</td><td>Orders of magnitude compared (powers of ten); Decompose a time series into trend, season and remainder; Variance by price, volume and mix; Scaling law on a log-log grid; Similarity map (multidimensional scaling); Scatter plot with marginal distributions; Impact of assumptions (sensitivity spider); Pairwise comparison with weights (AHP); Process variants from event data (process mining); Risk migration in the risk matrix; Seat distribution in a semicircle; Yield curve over time; Losses from peak (underwater chart); Impact of an event (event study)</td></tr>
<tr><td><b>Resolution paper with rationale</b></td><td>15</td><td>Derivation of the recommendation in stages; Must-have criteria per option (pre-selection); Options side by side as profiles; Criteria and weighting (criteria tree); Costs and benefits per option; Risks per option compared; Options across scenarios (robustness); Assumptions by evidence and impact; Tipping points of the recommendation (thresholds); Cost of waiting (delayed decision); Recommendation with reasons, conditions and alternatives; Dependencies of the decision (before and after); Voting status and sign-off; Motion in points; Next steps after the decision (30, 60, 90 days)</td></tr>
<tr><td><b>Distinctive chart forms</b></td><td>10</td><td>Price history with candles and moving averages (candlestick); Deviation from the normal distribution (Q-Q plot); Ranking in time-lapse (bar chart race); Runs through stations over time (Marey chart); Quantities in a circle by month or direction (Nightingale rose); Influence matrix with factor roles (Vester’s paper computer); Relationship network with groups and bridges (network analysis); Values by region as a circle cartogram (Dorling); Buffer consumption versus progress (fever chart); Solution space in a morphological box</td></tr>
<tr><td><b>Maps, sizes and time</b></td><td>10</td><td>Flows between places (flow map); Distance and direction around a center (distance rings); Two variables per region (bivariate tile map); Heights and depths next to well-known structures (size comparison); Shares or fill level in a silhouette (fill shape); Past forecasts against actuals (hedgehog chart); How often something happens (frequency); Long periods compressed into one day; Staffing, gaps and events on a 24-hour clock; Events by date and size (bubble timeline)</td></tr>
<tr><td><b>Countries and continents</b></td><td>6</td><td>Values per country as a choropleth map, quantities as circles, shares as rings, trends per country, outlines compared by size and a country profile with regions</td></tr>
<tr><td><b>Production and quality</b></td><td>6</td><td>Equipment effectiveness, line balancing, machine schedule, process capability, defect locations and failure modes</td></tr>
<tr><td><b>Inventory and supply chain</b></td><td>6</td><td>Inventory over time, items by value and variability, days of supply, on-time delivery, order quantity and amplified orders</td></tr>
<tr><td><b>Sustainability report</b></td><td>6</td><td>Double materiality, greenhouse gases, reduction pathway, emissions budget, taxonomy ratios and climate risks</td></tr>
<tr><td><b>Energy and buildings</b></td><td>6</td><td>Load duration curve, residual load, self-consumption with storage, consumption by outdoor temperature, energy classes and decarbonization pathway</td></tr>
<tr><td><b>Empty project</b></td><td>1</td><td>an empty column chart (“Grouped and stacked columns”); replaces the current project immediately</td></tr>
</tbody></table></div>
<h3>Create the sample catalog</h3>
<p>“Create sample catalog” in the “More options” menu adds a graphic with sample content to the current project for every module except the situation report, 291 graphics in total. This is good for browsing and comparing, but it makes the project large. Save your project first, or create the catalog in a copy of the file. The message after creating it offers “Undo”.</p>
''')

kap('liste', 'In the graphics list, you select, reorder and change graphics, including several at once', '''
<p>The graphics list on the left shows all graphics in the project as cards with preview, number, title and module. The number of graphics is shown at the top.</p>
<h3>Select a graphic</h3>
<ul>
<li>A click on a card makes the graphic the current graphic: The stage shows it fully built up, and the properties show its tabs.</li>
<li>With the keyboard, <kbd>Tab</kbd> moves from card to card, and <kbd>Enter</kbd> makes the focused graphic the current one.</li>
<li>“New graphic” below the list opens the module library (<a href="#anlegen">Creating graphics</a>).</li>
</ul>
<h3>Actions on a card</h3>
<p>When you hover over a card or it has the focus, four buttons appear at the top right:</p>
<div class="tab"><table><thead><tr><th>Button</th><th>Effect</th></tr></thead><tbody>
<tr><td>“Move up”</td><td>Swaps the graphic with the previous one.</td></tr>
<tr><td>“Move down”</td><td>Swaps the graphic with the next one.</td></tr>
<tr><td>“Duplicate”</td><td>Creates a copy directly after it, with “(copy)” added to the title, and selects it.</td></tr>
<tr><td>“Delete”</td><td>Removes the graphic without asking. The message offers “Undo”. Tiles in the situation report that point to the graphic are removed along with it. You can’t delete the last graphic of a project.</td></tr>
</tbody></table></div>
<h3>Change the order by dragging</h3>
''' + zwei(bild('07-liste-ziehen', 'Graphics list while dragging', breite=520, cap='While you drag, a line shows where the graphic will go', klasse='schmal'), '''<div>
<ul>
<li>Grab a card with the mouse or the pen and drag it. Dragging only starts after a few pixels of movement, so a simple click still selects.</li>
<li>A line between the cards shows where the graphic will go, and the title of the dragged graphic appears next to the pointer. At the top and bottom edges, the list scrolls along.</li>
<li>If the dragged card is part of a multiple selection, all selected graphics move together, in their previous order and directly one after the other. The pointer then shows something like “3 graphics”.</li>
<li><kbd>Esc</kbd> while dragging cancels, and nothing changes.</li>
<li>With the keyboard: Move to the card with <kbd>Tab</kbd>. <kbd>Alt</kbd>+<kbd>↑</kbd> or <kbd>Alt</kbd>+<kbd>↓</kbd> moves it by one position, or the whole selection if several are selected.</li>
<li>Every move is one undo step. The message “Graphic moved” offers “Undo”.</li>
</ul>
</div>''') + '''
<h3>Select several graphics</h3>
''' + bild('x-liste-auswahl', 'Graphics list with multiple selection', breite=520, cap='Selection mode: three graphics selected, the selection bar at the bottom', klasse='schmal') + '''
<ul>
<li><b>“Select”</b> at the top of the list turns on selection mode: Checkboxes appear on the cards instead of numbers, and every click selects or deselects a card. A second click on “Select” ends the mode and clears the selection.</li>
<li><b><kbd>Ctrl</kbd>+click</b> selects individual cards without the mode, and <b><kbd>Shift</kbd>+click</b> selects a range starting from the last card you clicked or from the current graphic.</li>
<li><b>Keyboard:</b> <kbd>Space</kbd> on a card selects or deselects it once selection mode is on or something is already selected. <kbd>Ctrl</kbd>+<kbd>A</kbd> in the list selects all graphics, and <kbd>Esc</kbd> clears the selection.</li>
<li>A simple click on a card outside selection mode clears the selection and makes this graphic the current one.</li>
</ul>
<p>The selection bar then appears at the bottom of the list: “3 graphics selected” with “All” and “Clear”, and below that “Edit together” for the assistant (see below), “Export” for the export dialog with the scope “Selected graphics” (<a href="#export">Export</a>) and “Delete”. “Delete” asks first. At least one graphic must remain, and tiles in the situation report that point to deleted graphics are removed too. “Undo” reverses this as well.</p>
<h3>Change several graphics in one step</h3>
''' + bild('08-sammel', 'Edit multiple graphics assistant', cap='The “Edit multiple graphics” assistant in the third step: effect of each change and preview of the changed graphics') + '''
<p>The “Edit multiple graphics” assistant applies the same change to many graphics at once, such as a new source after the start of a new month or a consistent format for a presentation. You open it with “Edit together” in the selection bar, with the selected graphics already chosen, or in the “More options” menu with “Edit multiple graphics …”. Without a selection, all graphics are then chosen. The assistant guides you through three steps. You can click the step names at the top as soon as a step is available. At the bottom, “Next” and “Back” move between steps, and on the left you see how many graphics are selected.</p>
<ol class="schritte">
<li><b>Choose graphics.</b> Check or uncheck cards with previews. “All” and “None” set everything, “All of one visualization …” adds all graphics of one module, and the search field filters by title or visualization.</li>
<li><b>Define changes.</b> Only what you switch on or select here is changed. Everything else stays as it is. A text field switches itself on when you type and off again when you clear it, so clearing a field undoes the change. To clear a value in all graphics, leave the field empty and turn on the switch in front of the row. The placeholder then states the effect, such as “Empty: footnotes are removed”. If a row says something like “Applies to 1 of 4”, the other graphics don’t have this field. They stay untouched.</li>
<li><b>Review and apply.</b> A table shows the new value and the effect for each change, such as “4 changed, 2 already set”. For find and replace, the assistant shows up to eight examples with the struck-out and the new text. Below that, you see previews of up to eight changed graphics. A button such as “Change 4 graphics” applies everything.</li>
</ol>
''' + bild('x-sammel-aenderungen', 'Assistant in the second step', cap='Second step, “Define changes”: the types of change on the left, find and replace with the number of matches on the right') + '''
<div class="tab"><table><thead><tr><th>Group</th><th>Change</th><th>Note</th></tr></thead><tbody>
<tr><td>Details below the graphic</td><td>“Source”, “Footnote”, “Tag” (none, Sample values, Assumption, Proposal, Own assessment)</td><td>Empty and switched on, “Source” removes the sources and “Footnote” removes the footnotes.</td></tr>
<tr><td>Numbers</td><td>“Unit”, “Decimal places”</td><td>Only for modules with this field. Empty and switched on, “Unit” removes the units. Empty decimal places mean “automatic”.</td></tr>
<tr><td>Surface</td><td>“Format” (16:9, 4:3, 1:1, 9:16 portrait, A4 landscape, parts of a slide such as “Half slide” with placement and size of the content), “Frame” (With title, subtitle and source; Graphic and source only; Graphic only)</td><td></td></tr>
<tr><td>Animation</td><td>“Build” (step by step according to the visualization’s default, or everything at once), “Pace” (slow, normal, fast), “Hold time per step in seconds”</td><td>“Everything at once” only works for modules that offer this build. An empty hold time sets the default of 2 seconds.</td></tr>
<tr><td>Interaction</td><td>“Tooltips on hover”, “Highlight connected elements”, “Show and hide series via the legend”</td><td>Each with “Turn on” or “Turn off”.</td></tr>
<tr><td>Clean up</td><td>“Remove manual adjustments to elements”</td><td>Resets moved, hidden and individually adjusted elements (<a href="#element">Element</a>).</td></tr>
<tr><td>Find and replace</td><td>“Search”, “Replace with”, “Match case”, “Whole words only”; “Search in”: Title and subtitle; Source, footnote, alt text; Content, steps, additional elements; Data tables</td><td>Changes only free text, and in data tables only column names and text cells. Icons, choice values and numbers stay untouched. An empty “Replace with” removes the match. The number of matches appears while you type.</td></tr>
</tbody></table></div>
<p>An invalid number, for example in the decimal places, locks the third step instead of counting as 0. If the settings don’t change any graphic, the assistant tells you, and the button to apply stays locked.</p>
<div class="box"><b>Undo everything with one click:</b> The assistant applies all changes as a single step. The message, such as “4 graphics changed”, offers “Undo”, and <kbd>Ctrl</kbd>+<kbd>Z</kbd> also undoes everything at once. After you apply the changes, the selection in the list is cleared.</div>
''')
