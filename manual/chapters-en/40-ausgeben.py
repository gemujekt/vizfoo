# Part D of the user guide: p&c, export, recipients, keyboard shortcuts, problems, limits, glossary
# expects: kap(), bild(), zwei(); the generator replaces the placeholders §NAME§, §SYMBOLE§

# ------------------------------------------------------------------ p&c
kap('pc', 'p&c prepares content with an AI assistant, and the studio checks and imports it', '''
<p>p&amp;c is the bridge between the studio and an AI assistant, for example Microsoft 365 Copilot or another chat assistant. For this, the studio creates instructions, a knowledge file and short briefs. The assistant answers with content, data, structure and animation steps in JSON format. The studio reads the response, checks every entry against the list of modules and fields, and builds graphics from it in your design.</p>
<div class="box"><b>Data only, nothing is executed.</b> The studio does not connect to the assistant; you copy briefs and responses back and forth yourself. No program code from a response is ever executed. The studio only imports entries it knows as a module, field, data column or building block. It removes HTML markup from texts, ignores unknown entries and lists them in the import report. Colors always come from the design, never from the response.</div>
<p>You open p&amp;c with the “AI assistant” button in the header bar. The “AI assistant (p&amp;c): create and import content” dialog has three tabs: “Create brief”, “Import response” and “Set up p&amp;c”. In buttons and messages, the studio also calls the assistant you set up “p&amp;c”, for example in “Response from p&amp;c”.</p>

<h3>Set it up once</h3>
''' + bild('62-pc-einrichten', 'Set up p&c tab', cap='“Set up p&amp;c” tab: instructions with character count, buttons for instructions and knowledge file') + '''
<ol class="schritte">
<li>In the dialog, open the “Set up p&amp;c” tab. Above the field you see the length of the instructions, for example “Instructions (7,775 of 8,000 characters)”. In both languages they stay under 8,000 characters, so they fit into the instructions field of an agent in Microsoft 365 Copilot.</li>
<li>Create an agent in the assistant. Click “Copy instructions” and paste the text into the agent’s “Instructions” field. “Instructions as file” saves the same text as the Markdown file <code>§NAME§-Anweisung.md</code>.</li>
<li>Download the “Knowledge file (module catalog)” (<code>§NAME§-Modulkatalog.md</code>) and add it to the agent as knowledge. The file describes all 292 modules, including the slide made of several parts with its fields. For each module it gives the purpose, fields, data columns, animation plans and a complete example. It also covers rules, format, scene language and all icon terms of the §SYMBOLE§. The instructions refer to this file explicitly.</li>
<li>Without an agent: put the instructions at the start of a new chat and attach the knowledge file. In both cases, the short briefs from the first tab are all you need after that.</li>
</ol>
<p>The instructions define what the assistant delivers: exactly one JSON code block with no text before or after it; an action title with at most 110 characters; a source as soon as numbers appear; no invented numbers (placeholders are tagged as an assumption); numbers in the data as JSON numbers; no em dashes and no words in capital letters; only module keys and field names from the catalog; a free scene when no module fits; one idea per animation step with a caption; and the brief ID returned unchanged. If the message, audience or material is unclear, the assistant first asks at most three questions.</p>

<h3>Language of the instructions</h3>
<p>Instructions, knowledge file and briefs follow the <b>graphics language</b>, not the interface language. If the project is set to English, they are created in English (file names <code>§NAME§ instructions.md</code> and <code>§NAME§ module catalog.md</code>). If the interface and graphics languages differ, a note in the dialog tells you which language the texts are created in. The keys of the format (<code>modul</code>, <code>titel</code>, <code>felder</code>, <code>daten</code> …) stay German in both languages.</p>
<p>For an English-language agent, set the graphics language to English (language button in the header bar or “Project settings”, see <a href="#sprache">Language</a>), then copy the instructions and knowledge file. The studio imports responses in German and in English regardless of this setting.</p>

<h3>Create a brief</h3>
''' + bild('60-pc-auftrag', 'Create brief tab', cap='“Create brief” tab: the briefs on the left, fields and the finished brief text on the right') + '''
<ol class="schritte">
<li>Choose a brief on the left. A box at the top explains what it is for. Briefs about the current graphic show its title.</li>
<li>Fill in the fields, for example material, question or audience. Empty fields appear in the brief as <code>[Bezeichnung]</code>, and the assistant then asks for them. For three briefs you also choose a module or leave “choose a fitting module” as it is. A chosen module adds its fields and an example to the brief.</li>
<li>The finished text appears in the “Brief for p&amp;c” field with its character count. Click “Copy brief” and paste it into the assistant’s chat.</li>
<li>“Continue to response” switches to the “Import response” tab. Next to the buttons you see what to do once the response arrives.</li>
</ol>
<p>Briefs in the “Create” and “Improve” groups end with a short quality check and the output rule: exactly one JSON code block. If the response gets too long, the assistant delivers the first graphics in full and the rest after you say “continue”.</p>
<div class="tab"><table><thead><tr><th>Group</th><th>Brief</th><th>What for</th></tr></thead><tbody>
<tr><td rowspan="8">Create</td><td>Graphic from a table</td><td>Metrics from Excel, a report or an analysis as a chart with an action title and two to five animation steps. Fields: table or file, question, audience, module.</td></tr>
<tr><td>Diagram from a description</td><td>Architecture, data flow, process or responsibilities from a concept text or an email thread; at most 14 elements. Fields: material, type of diagram, audience, module.</td></tr>
<tr><td>Animated explainer</td><td>Show a principle, an attack or a process to non-experts; as a free scene if no module fits. Fields: topic, audience, length, module.</td></tr>
<tr><td>Management presentation</td><td>Recommendation, decision or strategy for a board or committee: three to five graphics, from the key message to the proposed resolution.</td></tr>
<tr><td>Program and risk steering</td><td>Status of a program, schedule and cost situation, or risks against risk appetite for a steering committee or risk committee.</td></tr>
<tr><td>Architecture and strategy paper</td><td>Target architecture, application portfolio, migration or strategic direction; starts with an issue tree for the key question.</td></tr>
<tr><td>Situation report from metrics</td><td>Three to five building blocks (metrics, status, targets or risks, optionally a trend). You create the situation report itself in the studio and place the graphics as tiles.</td></tr>
<tr><td>New visual as a free scene</td><td>When no module fits: your own visualization made of building blocks with at most 16 elements, four to eight steps, camera moves and counters.</td></tr>
<tr><td rowspan="4">Improve</td><td>Sharpen message and title</td><td>Includes the current graphic. Title, subtitle and captions are sharpened; numbers and structure stay. Then use “Replace current graphic”.</td></tr>
<tr><td>Plan the animation storyline</td><td>Includes the current graphic and its animation plans: step plan, captions, pace and hold time for a talk or video.</td></tr>
<tr><td>Storyline across all graphics</td><td>Includes all graphics in their current order, each with its ID (<code>ref</code>), module, title, subtitle and existing captions. You get a new order by situation, complication and resolution, sharper titles without changed numbers, and at most two missing graphics. Fields: key message, audience. Then use “Apply texts and order”.</td></tr>
<tr><td>Suggest a better visual</td><td>Includes the current graphic: at most two alternatives with the same data. Then compare both versions and delete the weaker one.</td></tr>
<tr><td rowspan="3">Repair</td><td>Repair invalid JSON</td><td>The studio reports that the JSON is invalid. The brief includes the error message.</td></tr>
<tr><td>Continue a cut-off response</td><td>The response ends in the middle of the JSON. Afterwards, paste both responses one after the other.</td></tr>
<tr><td>Align field names with the catalog</td><td>The import report lists unknown fields or modules.</td></tr>
</tbody></table></div>
<div class="box"><b>Importing a storyline:</b> The “Storyline across all graphics” brief gives the assistant no data. It returns every existing graphic with its ID <code>ref</code> and texts only, and missing graphics in full and without an ID. The studio matches the entries to the existing graphics. The card summary reads, for example, “Texts for graphic 3 of the project, 1 caption · visualization and data stay”. “Apply texts and order” sets texts and order in one step (table below).</div>

<h3>The brief ID links brief and response</h3>
<p>Every brief ends with a <b>brief ID</b> made of “GS-” and seven characters, for example <code>GS-76KDA5C</code>. The assistant returns it in the <code>auftrag</code> field. If a pasted response belongs to a brief other than the one created last, the studio reports “The response belongs to brief …; the latest brief is …”. A new ID is created when you choose a different brief, and after each import. Repair briefs from the report carry the ID of the response, so the assistant recognizes the context.</p>

<h3>Import the response</h3>
''' + bild('61-pc-antwort', 'Import response with preview and report', cap='After “Check”: preview per graphic with selection, summary and import report') + '''
<ol class="schritte">
<li>Copy the complete response from the chat. Text before or after the JSON does no harm.</li>
<li>In the “Import response” tab, paste it into the “Response from p&amp;c” field. The studio checks pasted responses right away; “Check” or <kbd>Ctrl</kbd>+<kbd>Enter</kbd> checks again. “Paste from clipboard” reads the clipboard directly if the browser allows it. You can also drag a text file of up to 5 MB into the field. The studio merges several responses pasted one after the other.</li>
<li>Each graphic it recognizes appears as a card with preview, module, title and a summary, for example “4 fields imported, 7 data rows, 2 captions · 3 names mapped”. The import report follows below.</li>
<li>Use the “Graphic 1”, “Graphic 2” … checkboxes to choose which graphics you import. With several graphics, there are also “Select all” and “Select none”.</li>
<li>Choose how to import (table below). You can reverse every import with “Undo” in the message or with <kbd>Ctrl</kbd>+<kbd>Z</kbd>.</li>
</ol>
<div class="tab"><table><thead><tr><th>Button</th><th>Effect</th></tr></thead><tbody>
<tr><td>“Import 1 graphic as new” or “Import 3 graphics as new”</td><td>Adds the selected graphics at the end of the project and opens the first one.</td></tr>
<tr><td>“Replace current graphic”</td><td>Only with exactly one selected graphic: replaces the open graphic completely (module, content, data, steps) at its place in the list.</td></tr>
<tr><td>“Apply texts only to current graphic”</td><td>Only with exactly one selected graphic: applies title, subtitle, source, footnote and captions to the open graphic; module, fields and data stay.</td></tr>
<tr><td>“Apply texts and order”</td><td>Only for a response that names existing graphics by their ID (“Storyline across all graphics” brief); then it is the highlighted button. Applies title, subtitle, footnote and captions of the selected entries to the existing graphics and arranges the graphics in the order of the response. Selected new graphics appear at their place. Graphics the response does not name follow in their previous order. Module, fields, data and source stay. The message reads, for example, “Storyline applied (texts of 2 graphics)”.</td></tr>
</tbody></table></div>

<h3>What the import understands</h3>
<p>Assistants rarely stick exactly to a format. That is why the import is error-tolerant; the included test collection checks it against 73 typical responses. Among other things, the studio understands:</p>
<ul>
<li><b>Surroundings:</b> text before and after the JSON, Markdown, several code blocks, several responses one after the other, wrappers such as <code>antwort</code> or <code>response</code>, and a list of graphics at the top level. Graphics delivered twice are imported once.</li>
<li><b>Syntax:</b> comments, commas before closing brackets, missing commas, typographic and single quotation marks, keys without quotation marks, Python notation such as <code>True</code> and <code>None</code>, and escaped characters such as <code>&amp;quot;</code>.</li>
<li><b>Names:</b> English and mixed keys (<code>module</code>, <code>title</code>, <code>fields</code>, <code>data</code>, <code>steps</code>, <code>caption</code>), module names instead of keys in German or English, common terms such as “KPI”, “Ampel”, “Gantt” or “waterfall”, and small typos. If the module is missing, the studio infers it from the fields. Field names may be spelled differently, use the label instead of the key, sit outside <code>felder</code> or come as a list of names and values. List entries may use subkeys such as <code>items</code>, <code>name</code>, <code>value</code>, <code>owner</code> or <code>due</code>.</li>
<li><b>Data:</b> columns and rows, lists of objects, <code>labels</code> and <code>values</code>, series and categories, column-wise lists, the Chart.js form, nodes and links with indexes (for example for Sankey), Markdown tables and CSV text in the text field, and different column names.</li>
<li><b>Values:</b> numbers as text in German and English notation, with unit, currency and thousands separators (for example “3,2 Mio.” or “$3.2M”), percentage points, dates, quarters and times, scale words such as “hoch” or “medium”, traffic light colors, emoji traffic lights and yes, partly, no as status, placeholders such as “n/a”, English option values and icon names, and the tag in English (for example <code>assumption</code>, <code>sample</code>, <code>verified</code>).</li>
<li><b>Animation:</b> animation plans as a label or in English, pace as a word, hold time with a unit, and steps as plain texts or with <code>heading</code> and <code>caption</code>.</li>
<li><b>Texts:</b> the studio removes citation marks such as [1]. It shortens titles over 300 characters with a warning; from 110 characters on, you get a note.</li>
<li><b>Cut-off responses:</b> complete graphics, list entries and data rows are kept; the cut-off graphic is marked as “incomplete”. If you paste the continuation after it, the complete version replaces the cut-off one.</li>
</ul>

<h3>Read the import report</h3>
<p>Each card shows the number of its findings, for example “1 warning, 3 notes”, and takes the color of the most serious one. The “Import report (n)” opens by itself when it contains warnings, errors or ignored entries. Messages about the whole response appear above the cards, for example “Cut-off response partly recovered”.</p>
<div class="tab"><table><tbody>
<tr><td><span class="chip hinweis">Note</span></td><td>The studio adjusted something, for example “Module “bar chart” recognized as “balken”: …”, “Field “einheit” was outside “felder” and was imported” or “Citation marks such as [1] removed from 2 texts”. Usually there is nothing to do. For “Entry “…” is unknown and was ignored”, it is worth checking whether content gets lost.</td></tr>
<tr><td><span class="chip warnung">Warning</span></td><td>Something is missing or does not fit, for example “Source missing although the graphic shows numbers”, “Title missing”, “No data supplied” or “One text is too long for its space and is shortened”. Add it in the studio or return the findings.</td></tr>
<tr><td><span class="chip fehler">Error</span></td><td>A graphic could not be imported, for example “Module “…” is unknown (similar: …)”. It appears as a “Not imported” card.</td></tr>
</tbody></table></div>
<p>If the response cannot be read at all, you see “Not readable”. If there is no JSON in the response, the assistant usually asked questions; answer them in the chat. If the JSON is invalid, the studio shows the line, the column and an excerpt of the spot, and offers the matching repair brief, for example “Copy brief: Repair invalid JSON” or “View brief”.</p>
''' + bild('x-pc-fehler', 'Response without JSON: Not readable', cap='Response without JSON, for example with questions from the assistant: “Not readable” with a note and the matching brief') + '''

<h3>Response in another language</h3>
<p>If the response is in a different language than the project’s graphics, a note appears above the cards. Defaults such as axis titles follow the response; labels the graphics create themselves, such as totals and notes, appear in the graphics language. The “Graphics in the response language (English)” button switches the graphics language and refreshes the previews; the graphics already read are kept. The switch is one undo step.</p>
''' + bild('x-pc-sprachhinweis', 'Note for an English response in a German project', cap='English response in a German project: a note and a one-click switch') + '''

<h3>Return findings to p&amp;c</h3>
<p>If the report contains warnings, errors, ignored entries or graphics that were not imported, the “Return findings to p&amp;c” button appears. It copies the “Align field names with the catalog” brief with up to 60 findings and the same brief ID. Paste it into the chat and import the corrected response as usual.</p>

<h3>Pass findings from the check to p&amp;c</h3>
<p>In the “Check” tab (see <a href="#pruefung">Check</a>), every graphic with findings has a “To p&amp;c” button. It copies a brief with all findings for this graphic and its content. The assistant is asked to fix them without changing numbers or the message and to return the complete graphic. Open the same graphic and import the response with “Replace current graphic”.</p>

<h3>Free scene: when no module fits</h3>
<p>With <code>"modul": "szene"</code>, the assistant describes a visualization made of building blocks:</p>
<ul>
<li><b>Building blocks:</b> node (card with title, subtitle and icon), text, rectangle, circle, ellipse, line, arrow, edge (right-angled connector), container (zone, boundary or area), icon, counter (a number that counts up when it appears), callout, embedded chart and legend. Nodes and containers have a kind, for example focus, external, person, data store or critical.</li>
<li><b>Layout:</b> free in percent, as a grid of columns and rows, as a graph with automatic layout to the right or downward, or as a row, a column or a circle.</li>
<li><b>Steps:</b> show, hide and highlight elements, move the camera to an element or back to the whole, and move elements.</li>
<li><b>Colors</b> only as a color role of the design, for example <code>primary</code>, <code>accent</code>, a data series such as <code>reihe1</code> or a shade such as <code>stufe2</code>. The short form of the scene language in instructions and briefs lists as many data series as every design of the edition distinguishes; with seven series, that is <code>reihe1</code> to <code>reihe7</code>. The studio replaces or removes unknown building blocks, color values, icons and edges that lead nowhere, and reports this in the import report.</li>
</ul>
<p>In the “Content” tab, the scene appears as JSON. “Check and apply” applies changes, “Format” tidies the text, and “Building blocks” shows the description of all building blocks. The complete scene language is also in the knowledge file.</p>
''')

# ------------------------------------------------------------------ Export
kap('export', 'Exports bring the same graphic into twelve formats', bild('70-export', 'Export dialog', cap='Export dialog with all formats; PowerPoint selected here') + '''
<p>“Export” in the header bar opens the dialog. Choose the format on the left and the options on the right, then click “Export”. All formats come from the same scene and the same timing as the preview, so what you see in the studio is also in the file. Longer exports show progress with “Cancel”. Only one export runs at a time.</p>
<p><b>Scope:</b> For most formats you choose “Current graphic” or “All graphics in the project”. If several graphics are selected in the graphics list, “Selected graphics (n)” is added and preselected. Video, GIF, CSV and Excel always refer to the current graphic.</p>
<div class="tab"><table><thead><tr><th>Format</th><th>Result</th><th>Options and tips</th></tr></thead><tbody>
<tr><td><b>Interactive HTML</b></td><td>Standalone file with animation, interaction, data table and optional editing; in the sample project about 1.4 MB for one graphic and 2 MB for all</td><td>Scope; “Editing for recipients” (“Off: view and interact only”, “Change text and data”, “Full: also steps, elements, module”); “Start” (“Step by click”, “Play automatically (loop)”, “Scroll version (advances as you scroll)”). The file runs offline without network access; a strict content security policy allows only the embedded program parts. A situation report takes the graphics of its tiles along. Your own building blocks and saved versions are not included. See <a href="#empfaenger">Recipients</a>.</td></tr>
<tr><td><b>SVG</b></td><td>Vector graphic, text stays text</td><td>Scope; “State” (“Final state (everything visible)”, “Current step”, “Each step separately”); “Transparent background”. Several files come as a ZIP.</td></tr>
<tr><td><b>PNG</b></td><td>Raster graphic</td><td>Scope, state, “Resolution” 1× to 4×, transparent background. Each level shows the file width for the format of the graphics in the chosen scope, for example “1× (1,920 pixels wide)” and “2× (3,840 pixels wide)” for 16:9 or “1× (1,440 pixels wide)” for 4:3. With mixed formats, you see a range such as “1,440 to 1,920 pixels wide”. Several files come as a ZIP.</td></tr>
<tr><td><b>PDF</b></td><td>Vector, texts stay text</td><td>Scope and state. “Each step separately” gives one page per step, and “All graphics in the project” gives one file with all pages. The font of the design is embedded if the studio ships it (for Arial, the metrically identical Liberation Sans). Title, alt text and language are in the document properties.</td></tr>
<tr><td><b>MP4 video</b></td><td>Animation for Teams, intranet and presentations</td><td>“Resolution” 720p, 1080p, 1440p or 4K; “Frames per second” 25, 30, 50 or 60; “Sequence” by steps or time slider (only for graphics with periods); “Hold time per step in seconds”; “Burn in captions”; “Include subtitle file (WebVTT) and narration script”. The video is rendered frame by frame, not screen-recorded, and ends with 1.5 seconds of run-out. MP4 requires Chrome or Edge.</td></tr>
<tr><td><b>WebM video</b></td><td>Animation in an open format</td><td>Options as for MP4. If the browser cannot encode frame by frame, the studio records the animation in real time.</td></tr>
<tr><td><b>GIF</b></td><td>Short animation as an image, plays in a loop</td><td>“Width” 640, 960 or 1,280 pixels; “Frames per second” 10, 12, 15 or 20; sequence and hold time. For email and wikis; for long animations, a video works better.</td></tr>
<tr><td><b>PowerPoint (PPTX)</b></td><td>Native, editable shapes with animation</td><td>Scope; “Sequence” (“Animation on one slide (click sequence)”, “One slide per step with Morph”, “Final state only”); with animation on one slide, also “Animation start” and, for graphics with periods, “Time slider as animation: one step per period”. Click sequence, captions, visualization, source and alt text go into the notes; the design colors become the theme colors of the presentation. Details below.</td></tr>
<tr><td><b>draw.io</b></td><td>Shapes and connectors for further editing</td><td>Scope; “One page per step” (preselected). In diagrams, connectors stay attached to their nodes. Icons and filled curve areas come as embedded images.</td></tr>
<tr><td><b>CSV</b></td><td>Data of the current graphic</td><td>Data table, lists and settings as separate blocks. German uses semicolons and decimal commas, English uses commas and decimal points. Switches appear as Ja or Nein in German, and as Yes or No in English.</td></tr>
<tr><td><b>Excel</b></td><td>Data of the current graphic as a workbook (.xlsx)</td><td>One sheet per table (data, lists, settings) with a bold, frozen header row; numbers as numbers, switches as Ja or Nein, in English as Yes or No. Excel opens the file without a warning, and “Load file (Excel, CSV)” in the <a href="#daten">Data</a> tab reads it back in.</td></tr>
<tr><td><b>JSON</b></td><td>Graphic or project</td><td>Scope “Current graphic” or “Entire project”. For reloading with “Load project or graphic from JSON”, for archiving and as a template for p&amp;c. Single graphics also keep language, classification and design; a custom design travels along.</td></tr>
</tbody></table></div>

<h3>Exports follow the graphics language</h3>
<p>The export dialog and its messages appear in the interface language. The files themselves follow the graphics language. This applies to suffixes in the file name (“interaktiv” or “interactive”, “Daten” or “Data”, “Schritt 1” or “Step 1”), notes in PowerPoint, narration script, table headers and sheet names, number format, the CSV separator and the language code in HTML, PDF and PowerPoint. The interactive HTML opens in this language for the recipient. Your own column names and texts stay as you wrote them.</p>

<h3>PowerPoint: animation on one slide</h3>
<p>The studio translates every animation into native PowerPoint effects. The slide contains all shapes in their final position; the effects control when they appear. This keeps the slide fully editable, and you can fine-tune effects in the Animation Pane.</p>
<div class="tab"><table><thead><tr><th>In the studio</th><th>In PowerPoint</th></tr></thead><tbody>
<tr><td>Step</td><td>Click group: the first effect starts on click, the others “With Previous” with the same delay as in the studio</td></tr>
<tr><td>Fade in, Count up</td><td>Fade; numbers appear with their final value</td></tr>
<tr><td>Instant</td><td>Appear</td></tr>
<tr><td>Grow, Reveal</td><td>Wipe from the direction of growth; growing from the center: Zoom</td></tr>
<tr><td>Draw line</td><td>Wipe in the drawing direction; circles and rings: Wheel</td></tr>
<tr><td>Slide in</td><td>Float In</td></tr>
<tr><td>Follow path</td><td>Motion path from the first to the last point of the path with a short fade-in; afterwards, the element stays at the end of the path, as in the studio</td></tr>
<tr><td>Movement, resizing (also in the time slider)</td><td>Motion path and Grow/Shrink, with smooth acceleration</td></tr>
<tr><td>Content change, color change</td><td>Crossfade of two shapes at the same position</td></tr>
<tr><td>Highlight</td><td>Transparency of the other elements, lifted again in the next step</td></tr>
<tr><td>Hide</td><td>Fade as an exit effect</td></tr>
</tbody></table></div>
<p>“Animation start” defines the first step: “Starting point builds up, each further step on click” (default), “Starting point is shown, each further step on click” or “All steps play automatically”. The notes describe the click sequence, for example “Click 1: …”, with the caption of each step.</p>
<div class="box">Title, subtitle, source and footnote are shown right away. The studio exports graphics with camera moves or sliders as consecutive slides with Morph, because PowerPoint cannot animate a view section within one slide. The message after the export names these graphics. Morph is available from PowerPoint 2019 and in Microsoft 365; older versions crossfade instead.</div>

<h3>Video with subtitles and narration script</h3>
''' + bild('71-export-video', 'Video export', cap='Export as MP4: resolution, frame rate, hold time, burned-in captions and accompanying files') + '''
<p>If “Include subtitle file (WebVTT) and narration script” is on (default), the studio downloads two more files along with the video:</p>
<ul>
<li><b>.vtt:</b> subtitles per step (per period for the time slider) with exact timings. Most video players and platforms read them as subtitles you can turn on. This is more accessible than burned-in text.</li>
<li><b>Narration script (.txt):</b> title, subtitle, total duration and, for each step, time span, title and caption, with the source at the end. Use it to record a voice-over yourself or hand the text to a narrator.</li>
</ul>
<div class="box"><b>Which format for what?</b>
<div class="tab"><table><tbody>
<tr><td>Talk with slides</td><td>PowerPoint with “Animation on one slide (click sequence)”</td></tr>
<tr><td>Teams, intranet, video platform</td><td>MP4 with subtitle file</td></tr>
<tr><td>Sharing for exploring or adding to</td><td>Interactive HTML with a suitable editing level</td></tr>
<tr><td>Report and print</td><td>PDF, one page per step if needed</td></tr>
<tr><td>Web page, wiki, text document</td><td>SVG; where SVG does not work, PNG at 2× resolution</td></tr>
<tr><td>Email with a short animation</td><td>GIF</td></tr>
<tr><td>Further editing as a diagram</td><td>draw.io</td></tr>
<tr><td>Further calculations with the numbers</td><td>Excel or CSV</td></tr>
<tr><td>Archive, passing on to the studio or p&amp;c</td><td>JSON</td></tr>
</tbody></table></div></div>
''')

# ------------------------------------------------------------------ Recipients
kap('empfaenger', 'Recipients use the graphic without the studio and change only what you allow', bild('80-empfaenger', 'Recipient version', cap='Recipient version of an interactive HTML export') + '''
<p>Recipients open the interactive HTML by double-clicking it in a current browser, with no installation and no network connection. The file starts the way you chose under “Start” when exporting: step by click, automatically in a loop, or as a scroll version that builds up as you scroll.</p>
<p>The header bar contains “Choose graphic” (with several graphics), “Data table”, “Export”, “Edit” (only if allowed), “Present” and the language button.</p>
<ul>
<li><b>Operate:</b> playback bar below the graphic, arrow keys for the next and previous step, <kbd>Home</kbd> and <kbd>End</kbd> for the first and last step, <kbd>Space</kbd> to play. “Present” or <kbd>F5</kbd> shows the graphics full screen, as in the studio.</li>
<li><b>Explore:</b> hovering shows values and highlights connected elements. A click on the legend hides a series; the “hidden: …” chip above the graphic brings it back. In a situation report, a click filters all tiles (“Filter: …”). Links to other graphics take you there, and “Back” takes you back. You decide which of these options exist in the “Graphic” tab under “Interaction” (see <a href="#grafik">Graphic</a>).</li>
<li><b>Data table:</b> shows all values and lists as a table with right-aligned numbers, plus the alt text.</li>
<li><b>Export:</b> recipients can create SVG, PNG and CSV.</li>
</ul>

<h3>Edit, if allowed</h3>
''' + bild('81-empfaenger-bearbeiten', 'Recipient in edit mode', cap='Level “Change text and data”: only the “Content” and “Data” tabs appear on the right') + '''
<p>You choose the level when exporting, under “Editing for recipients”. Recipients turn editing on and off with “Edit”.</p>
<div class="tab"><table><thead><tr><th>Level</th><th>What recipients may do</th></tr></thead><tbody>
<tr><td>Off: view and interact only</td><td>View, play, explore, export. The “Edit” button is missing.</td></tr>
<tr><td>Change text and data</td><td>The “Content” tab (title, subtitle and the fields of the visualization) and the “Data” tab; texts and numbers also by double-clicking directly in the graphic. Structure, animation and design stay.</td></tr>
<tr><td>Full: also steps, elements, module</td><td>In addition, source, tag and footnote, the “Steps”, “Element” and “Graphic” tabs, and working directly on the graphic as in the studio: click text and type, drag columns and bars, paste Excel ranges, move and hide elements.</td></tr>
</tbody></table></div>
<p>The “Check” tab and p&amp;c exist only in the studio.</p>

<h3>Saving on the recipient’s side</h3>
<p>In edit mode, “Save” appears (also <kbd>Ctrl</kbd>+<kbd>S</kbd>). The studio suggests a file name with the suffix “edited”. In Chrome and Edge you choose the location in the save dialog; in other browsers, the file is downloaded. The original file stays unchanged unless you replace it yourself. The saved file is again a recipient version with the same editing level. If someone tries to close the window with unsaved changes, the browser asks for confirmation.</p>

<h3>Language of the recipient version</h3>
<p>The file opens in the graphics language that was set at export, so interface and graphics match. With the language button, recipients switch the interface to German or English. If “Edit” is on, the menu also contains “Graphics language”. The recipient version does not remember a switch; the next time it opens, the project language applies again.</p>

<h3>On a smartphone</h3>
<div class="zwei-bild handy">''' + bild('82-mobil-ansicht', 'Recipient version on a smartphone', breite=390, cap='View: graphic, playback bar and caption stacked', klasse='schmal') + bild('83-mobil-bearbeiten', 'Editing on a smartphone', breite=390, cap='Editing: the fields follow below the graphic', klasse='schmal') + '''</div>
<p>On narrow screens (below 760 pixels), the graphic, playback bar and editing are stacked. The graphics list is hidden, and you switch with “Choose graphic”; the header bar shows only icons. Detailed diagrams are easier to read in landscape.</p>
''')

# ------------------------------------------------------------------ Keyboard shortcuts
kap('tasten', 'Keyboard shortcuts make you faster', '''
<div class="box"><b>Mac:</b> Use <kbd>⌘</kbd> instead of <kbd>Ctrl</kbd>, and the Option key <kbd>⌥</kbd> instead of <kbd>Alt</kbd>. On a Mac, the studio shows ⌘ in the quick guide, buttons and hints, always with a plus sign: <kbd>⌘</kbd>+<kbd>K</kbd>, <kbd>⌘</kbd>+<kbd>V</kbd>, <kbd>⌘</kbd>+click.</div>
<p>The quick guide in the “More options” menu sums up the most important shortcuts. At the top, under “Working directly in the graphic”, it describes editing in place: a click on a text or number opens the input field, and <kbd>Alt</kbd>+click selects an element without editing the text. Shortcuts do not work while you type in an input field or while a dialog is open; <kbd>Ctrl</kbd>+<kbd>S</kbd> always saves.</p>
''' + bild('90-kurzanleitung', 'Quick guide dialog', cap='“Quick guide” dialog with way of working and keyboard shortcuts') + '''
<h3>General</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>Ctrl</kbd>+<kbd>S</kbd></td><td>Save; with <kbd>Shift</kbd>: Save as</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>Undo (up to 100 steps); in an open dialog only while a message with “Undo” is shown</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>Y</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd></td><td>Redo</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>K</kbd></td><td>Open command palette</td></tr>
<tr><td><kbd>F5</kbd></td><td>Present</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Close the topmost dialog; otherwise clear the selection</td></tr>
<tr><td><kbd>Tab</kbd> (first press)</td><td>Skip links “Skip to graphic” and “Skip to properties”</td></tr>
</tbody></table></div>
<h3>Steps and playback</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>→</kbd> / <kbd>←</kbd></td><td>Next / previous step</td></tr>
<tr><td><kbd>Home</kbd> / <kbd>End</kbd></td><td>First / last step</td></tr>
<tr><td><kbd>Space</kbd></td><td>Play and pause, when no button and no field has the focus</td></tr>
</tbody></table></div>
<h3>On the graphic</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td>Click or double-click on text or a number</td><td>Edit in place; <kbd>Tab</kbd> and <kbd>Shift</kbd>+<kbd>Tab</kbd> jump to the next and previous field, <kbd>Enter</kbd> applies, <kbd>Esc</kbd> discards</td></tr>
<tr><td><kbd>Enter</kbd> or <kbd>F2</kbd></td><td>Edit the text of the selected element</td></tr>
<tr><td>Digit</td><td>Overwrites the value of the selected element</td></tr>
<tr><td>Drag a column or bar</td><td>Lengthwise changes the value (finer with <kbd>Shift</kbd>), crosswise changes the order</td></tr>
<tr><td><kbd>Alt</kbd>+click</td><td>Select an element without editing the text; this selects the single part instead of the whole group</td></tr>
<tr><td><kbd>Alt</kbd>+arrow keys</td><td>Move the selected element, in larger steps with <kbd>Shift</kbd></td></tr>
<tr><td><kbd>Delete</kbd> or <kbd>Backspace</kbd></td><td>Delete the selected additional element or hide the element</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>V</kbd> on the stage</td><td>Paste an Excel range or bullet points, with preview</td></tr>
</tbody></table></div>
<h3>Graphics list and module library</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>Ctrl</kbd>+click / <kbd>Shift</kbd>+click</td><td>Select several graphics or templates individually / as a range</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>A</kbd></td><td>Select all graphics in the list or all visible templates</td></tr>
<tr><td><kbd>Enter</kbd> on a card in the graphics list</td><td>Open the graphic</td></tr>
<tr><td><kbd>Space</kbd></td><td>In the module library, select or deselect a template, as a range with <kbd>Shift</kbd>; the same in the graphics list while a multiple selection is active</td></tr>
<tr><td>Arrow keys in the module library</td><td>Move between templates</td></tr>
<tr><td><kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>Alt</kbd>+<kbd>↓</kbd></td><td>Move the graphic up / down in the list; selected graphics move together</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Clear the multiple selection; while dragging: cancel dragging</td></tr>
</tbody></table></div>
<h3>“Data” tab, command palette and p&amp;c</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>Enter</kbd> / <kbd>Shift</kbd>+<kbd>Enter</kbd> in the data table</td><td>Cell below / above</td></tr>
<tr><td><kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>Alt</kbd>+<kbd>↓</kbd> in the data table</td><td>Move the row up / down</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>V</kbd> in the data table</td><td>Paste an Excel range</td></tr>
<tr><td><kbd>↑</kbd> / <kbd>↓</kbd> or <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> in the command palette</td><td>Choose a suggestion; <kbd>PgUp</kbd> / <kbd>PgDn</kbd> jump by five</td></tr>
<tr><td><kbd>Enter</kbd> / <kbd>Esc</kbd> in the command palette</td><td>Run the command / close the command palette</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>Enter</kbd> in the “Response from p&amp;c” field</td><td>Check the response again</td></tr>
<tr><td><kbd>←</kbd> / <kbd>→</kbd> on the tabs of the p&amp;c dialog</td><td>Open the previous / next tab</td></tr>
</tbody></table></div>
<h3>Presentation and scroll version</h3>
<div class="tab"><table><thead><tr><th>Key</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>→</kbd>, <kbd>PgDn</kbd>, <kbd>Space</kbd>, <kbd>Enter</kbd> or click</td><td>Forward; at the end of a graphic, to the next one</td></tr>
<tr><td><kbd>←</kbd>, <kbd>PgUp</kbd> or <kbd>Backspace</kbd></td><td>Back; at the start of a graphic, to the previous one</td></tr>
<tr><td><kbd>Home</kbd> / <kbd>End</kbd></td><td>First / last graphic</td></tr>
<tr><td><kbd>P</kbd></td><td>Play and pause</td></tr>
<tr><td><kbd>Esc</kbd></td><td>End the presentation or scroll version</td></tr>
</tbody></table></div>
<p>You can also trigger interactive elements, such as legend entries or tiles in a situation report, with the keyboard: move to them with <kbd>Tab</kbd>, then press <kbd>Enter</kbd> or <kbd>Space</kbd>.</p>
''')

# ------------------------------------------------------------------ Problems
kap('probleme', 'Most common questions and problems take one step to solve', '''
<h3>Opening and saving</h3>
<div class="faq">
<details><summary>The file only shows a loading message or “… could not be unpacked”.</summary><p>The browser is too old to unpack the compressed program parts. Open the file in a current version of Chrome, Edge, Firefox or Safari. The message appears in German (“… konnte nicht entpackt werden”) or in English. In a recipient version it uses the project language; otherwise it uses the interface language last chosen in the browser, or the browser language. If no language can be determined, it appears in both languages.</p></details>
<details><summary>Every time I save, I get a download instead of overwriting the file.</summary><p>Chrome and Edge save directly to the same file: the first time you save, you choose the file you opened, and after that <kbd>Ctrl</kbd>+<kbd>S</kbd> writes there. Firefox and Safari create a download; the message then reads “Saved as download: … This file contains your work; open it from now on.” If the file is in a location without write permission, the studio also saves it as a download.</p></details>
<details><summary>A change is gone.</summary><p><kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes up to 100 steps while the file is open. You can restore older snapshots under “Versions” in the “More options” menu, provided you saved a snapshot. You bring back removed slides on the left under “Removed”.</p></details>
<details><summary>Two people have changed the same file.</summary><p>Open one of the two files and drag the other one into the window. The studio shows what will be added and merges both. If both changed the same place, both entries are kept (see <a href="#gemeinsam">Working together</a>).</p></details>
<details><summary>The studio reports “The file comes from a newer release”.</summary><p>To make sure nothing gets lost, the studio does not write to this file. Save your work as a new file, open the newer file with a double-click and drag your file into that window.</p></details>
</div>
<h3>Content and visualization</h3>
<div class="faq">
<details><summary>The check reports “n spots still contain sample text from the template”.</summary><p>A template comes with sample texts. Replace or delete them. The button above the graphic shows how many sample spots you have already adjusted and jumps to the next open spot. As long as the graphic is tagged as “Sample values”, the finding is only a note.</p></details>
<details><summary>Text is cut off, or the check reports “Text does not fit its box”.</summary><p>Shorten the text, or choose a different visualization or a larger format. In diagrams, it helps to shorten labels to two to four words and put details in the subtext. When you type directly on the graphic, an indicator shows whether the text fits or is reduced in size.</p></details>
<details><summary>The check reports texts smaller than 10 pt.</summary><p>There are too many elements side by side. Split the diagram into two graphics, change the direction in the “Content” tab, shorten connector labels or group nodes into zones.</p></details>
<details><summary>The check reports “Highlight “…” does not occur in the data”.</summary><p>“Highlight category” contains a value that does not exist in the data, often from the sample content. The graphic then shows all categories the same way. Clear the field or enter an existing category.</p></details>
<details><summary>A connection in the diagram is missing.</summary><p>“von” or “nach” refers to an ID that does not exist; the check reports “ID … does not exist, so the connection is not drawn.” Correct the ID in the “Content” tab.</p></details>
<details><summary>The time slider does not appear.</summary><p>The data table needs a column of type period with at least two periods, and the module must support the time slider (see <a href="#module">Modules</a>). Then the playback bar offers the choice of “Steps” or “Time slider”.</p></details>
<details><summary>Pasting on the stage with <kbd>Ctrl</kbd>+<kbd>V</kbd> does nothing.</summary><p>The focus must not be in an input field, and no dialog may be open; click once on an empty spot of the stage. If the studio recognizes neither a table nor a list, it reports “The clipboard contains nothing that can be read as a table or list.” Bullet points need a visualization with a list; otherwise choose a suitable one with “New”.</p></details>
</div>
<h3>Language and design</h3>
<div class="faq">
<details><summary>After switching the language, some texts are still in the old language.</summary><p>The studio only translates texts it created itself and that are still unchanged: sample and default texts, the sample project, standard steps and common units. Your own texts stay unchanged, even single words; translate them yourself. The check reports numbers written in the notation of the other language. The switch is one undo step: <kbd>Ctrl</kbd>+<kbd>Z</kbd> restores the previous state.</p></details>
<details><summary>The interface is in English and the graphics are in German (or the other way around).</summary><p>Interface and graphics have separate languages. In the language menu of the header bar, the top entries switch both, and the entries under “Graphics language” switch only the graphics. The graphics language is also in the “Project settings” (see <a href="#sprache">Language</a>).</p></details>
<details><summary>My custom design changes my brand colors.</summary><p>To keep texts and lines readable, the studio slightly lightens or darkens colors that are too weak; the hue stays. “Use original” reverses a single adjustment, and “Use brand colors exactly, even if text or lines become hard to read” reverses all of them. The readability warnings then remain.</p></details>
<details><summary>The font of my design looks different in the PDF.</summary><p>Only the fonts under “Embedded, also in PDF” are embedded. PowerPoint uses a font installed on the device, but the PDF shows a substitute font. The design editor tells you this when you choose the font.</p></details>
<details><summary>My custom design is missing in another project or on another device.</summary><p>A custom design is stored in the project and travels with the file. For new projects, the browser also remembers it, but only on this device and in this browser. To pass it on, save the design “As file” and load it elsewhere with “Import design …”.</p></details>
</div>
<h3>p&amp;c</h3>
<div class="faq">
<details><summary>p&amp;c answers with text instead of JSON.</summary><p>Usually the assistant asked questions; the studio reports “The response contains no JSON”. Answer the questions in the chat. Otherwise, check whether the instructions are stored in the agent, and ask: “Output the result only as a JSON code block in the §NAME§ format.”</p></details>
<details><summary>The response breaks off in the middle of the JSON.</summary><p>The studio recovers all complete graphics and marks the cut-off one as “incomplete”. For the rest, use the “Continue a cut-off response” brief and paste both responses one after the other; the complete version then replaces the cut-off one.</p></details>
<details><summary>“Paste from clipboard” does not work.</summary><p>The browser does not allow access to the clipboard. Click into the “Response from p&amp;c” field and paste with <kbd>Ctrl</kbd>+<kbd>V</kbd>; the check starts right away.</p></details>
<details><summary>The studio reports “The response belongs to brief …”.</summary><p>The brief ID of the response does not match the brief created last. Check whether you copied the right response. You can still import it.</p></details>
<details><summary>The response is in English, the project is in German.</summary><p>A note above the cards explains the consequences. Import the graphics as they are, or switch the project with “Graphics in the response language (English)”. For German responses, create briefs while the graphics language is German.</p></details>
</div>
<h3>Import and export</h3>
<div class="faq">
<details><summary>An Excel file does not load.</summary><p>The studio reads .xlsx, .xlsm and .csv, including the workbook from its own Excel export. Save files in the old .xls format as .xlsx or .csv in Excel, or copy the range and paste it. Encrypted workbooks cannot be read.</p></details>
<details><summary>The MP4 export reports that the browser cannot create MP4 (H.264).</summary><p>Use Chrome or Edge, or choose WebM. At 4K, it helps to go down to 1080p.</p></details>
<details><summary>The subtitle file and narration script are missing after the video export.</summary><p>The studio downloads the video, the .vtt file and the narration script as three separate downloads. If the browser asks whether the page may download several files, allow it and export again.</p></details>
<details><summary>In PowerPoint’s editing view, texts lie on top of each other.</summary><p>For content changes, for example values in the time slider, there is one shape per state at the same position; the animation crossfades them one after the other. In the slide show, only one is ever visible. For a calm editing view, choose “One slide per step with Morph”.</p></details>
<details><summary>The PowerPoint file shows no Morph.</summary><p>Morph is available from PowerPoint 2019 and in Microsoft 365; older versions crossfade instead. The shapes stay editable either way. “Animation on one slide (click sequence)” does not need Morph.</p></details>
<details><summary>Recipients do not see an “Edit” button.</summary><p>The file was exported with “Off: view and interact only”. Export again with “Change text and data” or “Full: also steps, elements, module”.</p></details>
</div>
''')

# ------------------------------------------------------------------ Limits
kap('grenzen', 'Version §VERSION§ has known limits', '''
<h3>Working and saving</h3>
<ul>
<li>Several people work together with files: the studio merges the states when you save or merge a version (<a href="#gemeinsam">Working together</a>). Live editing in a shared window is not available.</li>
<li>Two people do not type letter by letter in the same sentence; this gives two versions to choose from.</li>
<li>Your own building blocks are stored in the project and travel with the studio file; you can also pass on custom designs as a design file.</li>
<li>Only Chrome and Edge save directly to the same file; other browsers save as a download.</li>
<li>Undo goes back up to 100 steps and works only while the file is open. Save lasting snapshots under “Versions”.</li>
<li>The interface and graphics are available in German and English. When you switch the language, the studio only translates unchanged sample and default texts, standard steps and common units, not your own texts.</li>
<li>The browser remembers custom designs only on the device in question; in the project, they travel along. Fonts that are only installed on the device are not embedded; the PDF shows a substitute font.</li>
</ul>
<h3>Data and p&amp;c</h3>
<ul>
<li>From Excel, the studio reads values, not formulas, macros or external references; formulas come with their last calculated value. The old .xls format is not read.</li>
<li>p&amp;c has no direct connection to the assistant: you copy briefs and responses by hand. How good a response is depends on the assistant and the material; spot-check numbers against the source.</li>
</ul>
<h3>Export</h3>
<ul>
<li>MP4 requires Chrome or Edge. Videos have no sound; the subtitle file and narration script make a later voice-over easier.</li>
<li>Video, GIF, CSV and Excel always export the current graphic, not several at once.</li>
<li>PowerPoint does not count numbers up and cannot move a view section within one slide: numbers appear with their final value, and camera moves and sliders become consecutive slides. Partly shown icons, for example in “Quantities as pictograms (isotype)”, appear in PowerPoint as a whole icon or no icon.</li>
<li>The interactive HTML does not include your own building blocks or saved versions. Recipients export only SVG, PNG and CSV.</li>
</ul>
<h3>Visualization</h3>
<ul>
<li>Very wide diagrams and small tiles in a situation report reduce the font size; the check reports texts below 10 pt. From about six elements side by side, it is worth splitting the content.</li>
<li>Many modules have a fixed upper limit and report it in the check, for example: “Pairwise comparison with weights (AHP)” shows at most nine criteria, “The same values in four forms” at most seven categories, “Orders of magnitude compared” at most eight quantities, “Difference between two groups with estimation interval” the first four groups, “Seat distribution in a semicircle” at most 800 seats, and the technology radar four sectors.</li>
</ul>
''')

# ------------------------------------------------------------------ Glossary
kap('glossar', 'Glossary', '''
<div class="tab"><table><tbody>
<tr><td><b>Alt text</b></td><td>Description of the graphic for screen readers and search functions; the studio creates it from title, subtitle, values and source, and you can overwrite it.</td></tr>
<tr><td><b>Other form</b></td><td>Button at the stage: shows the same content in other suitable visualizations; a click switches. Title, values, pace, hold time and interaction carry over, and the captions too if the number of steps is the same.</td></tr>
<tr><td><b>Instructions</b></td><td>Text under 8,000 characters that sets the role, rules and format for p&amp;c for an AI assistant.</td></tr>
<tr><td><b>Brief, brief ID</b></td><td>Finished text for the assistant from the “Create brief” tab; the ID (GS-…) matches the response to the brief.</td></tr>
<tr><td><b>Action title</b></td><td>Title as a complete sentence with the key message.</td></tr>
<tr><td><b>Building block</b></td><td>Your own saved graphic with content that you can insert like a module.</td></tr>
<tr><td><b>Editing level</b></td><td>Permission for recipients chosen at HTML export: Off, Change text and data, or Full.</td></tr>
<tr><td><b>Command palette</b></td><td>Input for commands in everyday language, opened with <kbd>Ctrl</kbd>+<kbd>K</kbd>, for example “Add Q1 2027” or “Unit EUR m”.</td></tr>
<tr><td><b>Clean copy</b></td><td>Studio file for sharing, without removed items, second versions and earlier values.</td></tr>
<tr><td><b>Data sheet</b></td><td>Table below the graphic, shown and hidden with the “Data” button at the stage; cell and element light up together.</td></tr>
<tr><td><b>Design</b></td><td>Look of the graphics with color roles, palettes and font. You can choose from §GESTALTUNGEN§, as well as custom designs from color codes, a PowerPoint template, a logo or a design file.</td></tr>
<tr><td><b>Edition</b></td><td>Version of the studio with its own name, logo, interface, icon library, fonts and standard designs; the core with modules and functions is the same in all editions.</td></tr>
<tr><td><b>Recipient version</b></td><td>Interactive HTML from the export that recipients use without the studio and, if allowed, change.</td></tr>
<tr><td><b>Color role</b></td><td>Named color of the design, for example primary color, accent, series 1 or a traffic light color; modules and free scenes use only color roles.</td></tr>
<tr><td><b>Free scene, scene language</b></td><td>Your own visualization made of building blocks, layout and steps when no module fits; p&amp;c can deliver it directly.</td></tr>
<tr><td><b>Tag</b></td><td>Chip on the graphic that marks sample values, assumptions, proposals or an own assessment.</td></tr>
<tr><td><b>Click group</b></td><td>Effects in PowerPoint that start together with one click; every step of the studio becomes a click group.</td></tr>
<tr><td><b>Scroll version</b></td><td>View in which the graphics build up step by step as you scroll; title and captions appear next to the graphic.</td></tr>
<tr><td><b>Morph</b></td><td>PowerPoint transition in which elements move from one slide to the next into their new state.</td></tr>
<tr><td><b>p&amp;c</b></td><td>The studio’s bridge to an AI assistant: instructions, knowledge file, briefs and error-tolerant import of the response; in buttons and messages also the name of the assistant.</td></tr>
<tr><td><b>Period</b></td><td>Point in time in the data, for example a month or quarter; the time slider plays several periods one after the other.</td></tr>
<tr><td><b>Connector bar</b></td><td>Shared line along which several connectors run to one target.</td></tr>
<tr><td><b>Security policy</b></td><td>Rule in the file header that defines which program parts may run (Content Security Policy); it blocks network access and external scripts.</td></tr>
<tr><td><b>Graphics language</b></td><td>Language of a project’s labels, samples, number format, exports and p&amp;c texts; set separately from the interface language.</td></tr>
<tr><td><b>Import report</b></td><td>List per graphic of what the studio recognized, adjusted or ignored when importing a p&amp;c response, in the levels note, warning and error.</td></tr>
<tr><td><b>WebVTT</b></td><td>Widely used file format for subtitles with timings (.vtt).</td></tr>
<tr><td><b>Knowledge file</b></td><td>Module catalog for the assistant with all modules, fields, data columns and examples.</td></tr>
<tr><td><b>Time slider</b></td><td>Playback mode that shows the periods of a data table one after the other; the “Time slider” option in the playback bar.</td></tr>
<tr><td><b>Additional element</b></td><td>Text, callout, rectangle, highlight (frame), circle, line, arrow or icon that you place on top of the graphic.</td></tr>
<tr><td><b>Two versions</b></td><td>Two entries by different people in the same place; both are kept until you decide.</td></tr>
</tbody></table></div>
''')
