# Part C of the user manual 2.1: sprache, gestaltung, pruefung, praesentieren, projekt
# expects: kap(), bild(), zwei()

# ------------------------------------------------------------------ sprache
kap('sprache', 'The interface and the graphics speak German or English, separately if you like', bild('50-sprache-menu', 'Language menu open in the header bar', cap='The language menu: the interface language at the top, the graphics language below') + '''
<p>The studio is fully bilingual. It has two levels that are usually set the same way but can be chosen separately:</p>
<div class="tab"><table><thead><tr><th>Level</th><th>What it covers</th><th>Where it is stored</th></tr></thead><tbody>
<tr><td><b>Interface language</b></td><td>Menus, dialogs, buttons, messages, check findings, quick guide, module names and field labels.</td><td>In the browser. The studio opens in this language next time. On the very first start, the browser language applies (German, otherwise English), unless your edition sets a language.</td></tr>
<tr><td><b>Graphics language</b></td><td>Sample content, labels the graphic creates itself (such as axes, legends, “Source:”), step names, number and unit format, writing rules of the check, briefs for p&amp;c, table headers in exports.</td><td>In the project, so in the saved file.</td></tr>
</tbody></table></div>
''' + bild('51-englisch', 'The studio with a German interface', cap='The same project with a German interface and German graphics') + '''
<h3>Change the language</h3>
<p>The language button on the right of the header bar shows the code of the interface language (“DE” or “EN”). Click it to open the menu with two sections:</p>
<ul>
<li><b>“Interface language”:</b> “Deutsch” or “English”. This choice switches the interface <i>and</i> the graphics together. The entries always appear in their own language, so you can find them even in an interface you don’t read.</li>
<li><b>“Graphics language”:</b> switches only the graphics. The note names the number format: “Numbers like 1.234,5; labels and samples in German” or “Numbers like 1,234.5; labels and samples in English”.</li>
</ul>
<p>The current choice has a check mark. You can also choose the graphics language in the <a href="#projekt">project settings</a> in the “Graphics language” field.</p>
<div class="box"><b>English interface, German graphics:</b> First choose “English” at the top (both become English). Then, under “Graphics language” below, choose “Deutsch”. The reverse works the same way.</div>
<h3>What happens when you change the graphics language</h3>
<ul>
<li><b>Sample and default texts are translated.</b> The studio translates only texts it created itself that are still word for word as it wrote them: sample content and module defaults, the texts of the sample project, standard steps such as “Starting point” and “Overall picture”, placeholders such as “Text” and “Note”, and units such as “EUR m” or “percentage points”. This applies to all graphics, the project title and your own building blocks.</li>
<li><b>Your own texts stay.</b> The studio does not change what you wrote yourself, even if the text is a single word that is in the studio’s dictionary, such as a subtitle “Target”.</li>
<li><b>Numbers and units follow the language.</b> Numbers from the data table and values the graphic creates appear in the new format right away. Numbers you typed into a text stay as they are. The <a href="#pruefung">check</a> points out an unsuitable format and fixes it if you want.</li>
<li><b>Alt texts:</b> An alt text that still matches the automatically created text exactly is created again in the new language. Your own alt texts stay.</li>
<li><b>Exact return.</b> The studio remembers every translation in the project. When you switch back, every translated text reads exactly as before, even if an English term has several German equivalents.</li>
<li><b>One undo step.</b> The whole switch is one step. The message after the switch offers “Undo”, and so does <kbd>Ctrl</kbd>+<kbd>Z</kbd>. If you switched both levels in the top section, the interface also returns to its previous language.</li>
</ul>
''' + zwei(bild('52-sprache-de', 'Graphic with German labels', breite=600, cap='Graphics language German'), bild('53-sprache-en', 'The same graphic with English labels', breite=600, cap='The same graphic in English')) + '''
<h3>Numbers and units by language</h3>
<div class="tab"><table><thead><tr><th>Value</th><th>German</th><th>English</th></tr></thead><tbody>
<tr><td>Decimal number with thousands separator</td><td>1.234,5</td><td>1,234.5</td></tr>
<tr><td>Percent</td><td>12,5 % (with a space)</td><td>12.5% (without a space)</td></tr>
<tr><td>Amount in millions</td><td>18,6 Mio. Euro</td><td>EUR 18.6m</td></tr>
<tr><td>Negative amount</td><td>−0,8 Mio. Euro</td><td>−EUR 0.8m</td></tr>
<tr><td>Amount without magnitude</td><td>1.450 EUR</td><td>EUR 1,450</td></tr>
<tr><td>Magnitudes</td><td>Tsd., Mio., Mrd.</td><td>k, m, bn</td></tr>
<tr><td>Difference between two percentages</td><td>Prozentpunkte (Pkt.)</td><td>percentage points (pp)</td></tr>
<tr><td>Date in sample texts</td><td>30.11.2026</td><td>11/30/2026</td></tr>
</tbody></table></div>
<p>In English, currencies come before the number and magnitudes directly after it. The minus sign comes before the currency. You enter the unit in the module (for example in the “Unit” field). The studio translates common units such as “Mio. Euro”, “Tsd. Euro”, “Mrd. Euro”, “Pkt.” or “Prozentpunkte” when you switch the language (“Mio. Euro” becomes “EUR m”). Other units stay as you wrote them.</p>
<h3>Check, p&amp;c and exports</h3>
<ul>
<li>The <a href="#pruefung">check</a> applies the writing rules of the graphics language. For English graphics, for example, that means “12.5%”, English quotation marks “ ” and sentence case in the title. The findings appear in the interface language.</li>
<li>Instructions, knowledge file and briefs for <a href="#pc">p&amp;c</a> follow the graphics language. If the assistant answers in a different language, the import report points this out.</li>
<li>Exports use the graphics language, including number format and table headers.</li>
<li>New graphics from the module library get sample content in the graphics language. Graphics you add from a JSON file or another studio file are brought into the project language.</li>
</ul>
<h3>Recipient version</h3>
<p>The <a href="#empfaenger">recipient version</a> always opens in the project language, no matter what the recipient’s browser remembers. Recipients can switch the interface with the language button; the choice lasts only until they close it. They can change the graphics language only if you allowed editing and “Edit” is turned on.</p>
<h3>Which language applies when you open the studio</h3>
<ol>
<li>If you have chosen an interface language in this browser before, the studio opens in that language.</li>
<li>Otherwise the interface follows the language of the saved project, without remembering it.</li>
<li>A new studio without a saved project starts in German; the sample project is created in the interface language.</li>
</ol>
''')

# ------------------------------------------------------------------ gestaltung
kap('gestaltung', 'The design sets the colors and fonts of all graphics, and you can create custom designs from your brand colors', bild('40-gestaltung-menu', 'Design selection open', cap='The design button in the header bar opens the standard designs, custom designs and the design editor') + '''
<p>The design applies to the whole project. Switching it recolors all graphics at once without changing any content. Colors for series, surfaces, traffic lights and highlights always come from the design. The studio includes §GESTALTUNGEN§; new projects start with “§STD§”.</p>
<h3>Choose a design</h3>
<ul>
<li>The <b>design button</b> in the header bar shows a color strip and the name of the current design. Click it to open the menu with the sections “Standard designs” and “Custom designs”. Dark designs carry the note “dark” unless their name already contains it.</li>
<li>You can also choose the design in the <a href="#projekt">project settings</a> in the “Design” field.</li>
<li>The switch is one undo step.</li>
</ul>
''' + bild('42-dunkel', 'Graphic in a dark design', cap='The same graphic in the design “§DUNKEL§”') + '''
<p>Dark designs such as “§DUNKEL§” work well on stage, on screens and in video. For printed documents and PDF, light designs are easier to read.</p>
<h3>Create a custom design</h3>
''' + bild('41-design-editor', 'Custom design dialog with preview', cap='The design editor: inputs on the left, on the right a preview with the current graphic, palettes and the check') + '''
<p>In the design button menu, “Create custom design …” opens the editor. “Use current design as a starting point …” takes the colors of a standard design as a starting point (name “… customized”). For a custom design, the entry reads “Edit current design …”. The pencil next to a custom design also opens it for editing.</p>
<div class="tab"><table><thead><tr><th>Input</th><th>Effect</th></tr></thead><tbody>
<tr><td><b>Name</b></td><td>Appears in the design button and in the selection, 60 characters at most.</td></tr>
<tr><td><b>Brand colors</b></td><td>Up to eight colors via color picker or color code (three-digit codes work too, such as #07C). The first is the <b>primary color</b> for titles and highlights, the second the <b>accent</b>. In this order the colors also fill columns, lines and shares. The arrow (“Move up”) moves a color up one place, the cross (“Remove”) takes it out.</td></tr>
<tr><td><b>Background</b></td><td>“Light” or “Dark”.</td></tr>
<tr><td><b>Gray tones</b></td><td>“Cool”, “Neutral” or “Warm” for lines, surfaces and muted text.</td></tr>
<tr><td><b>Font</b></td><td>“Embedded, also in PDF” (the studio’s fonts), “Installed on this device” (common system fonts) or “Other font …” with the name as PowerPoint knows it. For fonts that are not embedded, the PDF uses Helvetica or Times as a substitute. If the font is not installed on your device, the preview shows a substitute font.</td></tr>
<tr><td><b>Fine-tuning</b></td><td>“Signal colors for status and traffic lights” (positive, warning, negative; “Default” resets them), the “Background color” on a dark background (otherwise derived from the primary color) and the switch “Use brand colors exactly, even if text or lines become hard to read”.</td></tr>
</tbody></table></div>
<h3>Import colors instead of typing them</h3>
<p>The “Import from” bar at the top of the editor reads colors from existing documents. You can also simply drag a file onto the dialog.</p>
<div class="tab"><table><thead><tr><th>Button</th><th>What is imported</th></tr></thead><tbody>
<tr><td><b>“PowerPoint template”</b></td><td>From .potx, .pptx, .ppsx or .thmx: accent colors 1 to 6 of the color scheme, a colored second dark color, the font of the master and the name of the color scheme. If the slide background is dark, the design becomes dark.</td></tr>
<tr><td><b>“Logo or image”</b></td><td>Up to six prominent colors, weighted by area and saturation. White, black and gray barely count.</td></tr>
<tr><td><b>“Paste color codes”</b></td><td>Text from a style guide, website or email. The studio recognizes #RGB, #RRGGBB, rgb(…), hsl(…), “RGB 0/69/125”, “R 0 G 69 B 125” and “HEX 00457D”. White and black are skipped. Before you import, the field shows how many colors it found.</td></tr>
<tr><td><b>“Design file”</b></td><td>A studio design file (<code>.vizfoo-design.json</code>), a design file of another kind, or a text, CSS or palette file with color codes (.json, .txt, .css, .scss, .gpl, 5 MB at most).</td></tr>
</tbody></table></div>
<p>After the import, a message says what was read, for example “4 colors and the font Aptos”. Check the order and the preview. “Undo” in the message restores the previous state. “Import design …” in the design button menu opens the editor directly with a file you choose.</p>
<h3>What the studio adds and checks</h3>
<ul>
<li><b>Missing colors:</b> From just a few brand colors, the studio builds a complete design with at least six distinguishable data series, sequential shades, a diverging scale, traffic light colors, gray tones and surfaces. The palettes “Data series”, “Sequential”, “Diverging” and “Traffic light” show the result.</li>
<li><b>Readability:</b> If a brand color is too light for text or lines (or too dark on a dark background), the studio shifts only its lightness; the hue stays. Every adjustment appears with its old and new color code in the “Check” list, and “Use original” reverts it.</li>
<li><b>Check:</b> Text at least 4.5:1 on the background and surfaces, readable text on the primary color, data series at least 3:1 against the background, the first six series easy to tell apart, and the first four also with red-green color blindness. Warnings name the reason. For colors used exactly, “Adjust automatically” offers to correct them.</li>
<li><b>Preview:</b> the current graphic and three sample modules. The “Vision” selection simulates “Red-green color blindness”, “Red color blindness”, “Blue-yellow color blindness” and “Grayscale”.</li>
</ul>
<p>“Apply design” (when editing, “Apply changes”) sets the design for the project; this is one undo step. “Cancel” discards your inputs.</p>
<h3>Where custom designs are stored</h3>
<ul>
<li><b>In the project:</b> The design travels with the saved file, with versions and with HTML exports, so recipients see the same colors. In a PowerPoint export, the colors go into the presentation’s color scheme. A JSON export of single graphics takes the custom design along.</li>
<li><b>Under “My designs” in the browser:</b> The browser also remembers the design, so it is ready under “Custom designs” in new projects. If the browser does not allow this, the design stays in the project only, and the message tells you so.</li>
<li><b>As a design file:</b> “As file” in the editor saves a <code>.vizfoo-design.json</code> to share. Others import it with “Design file” or “Import design …”.</li>
<li><b>Delete:</b> “Delete” in the editor removes the design from “My designs” and from the project. Graphics with this design get “§STD§” again. The message afterwards offers “Undo”.</li>
</ul>
<h3>Reserved areas</h3>
<p>If a third-party template writes into areas of the slide, such as a logo, footer or page number, or if areas must stay free, set them once on the design: design menu, “Reserved areas …”. You can set edge strips at the top, bottom, left and right, rectangles in the corners, and details the template writes itself (source, tag, classification). The values are pixels of a 1920 × 1080 slide; in PowerPoint, 1 cm is about 57 pixels.</p>
<p>Title, graphic, the boxes of a slide with several parts and the footer then use only the remaining area. While you edit, the areas appear dashed; in all exports they stay empty. The setting is stored in the project and applies to all graphics with this design. A single slide can differ in the “Graphic” tab under “Reserved areas”: as in the design, none or its own, for example for a title slide with a large logo. The check reports elements that extend into a reserved area.</p>
''')

# ------------------------------------------------------------------ pruefung
kap('pruefung', 'The check finds rule violations before others see them', zwei(bild('43-pruefung', 'Check tab with findings', breite=404, cap='The “Check” tab with findings and the “To p&amp;c” button', klasse='schmal'), '''<div>
<p>The check runs in the background across all graphics in the project, shortly after every change. The “Check” button in the header bar shows the number of <b>errors and warnings</b>; it does not count notes. The number turns red as soon as there is an error, and yellow for warnings. Click it to open the “Check” tab on the right.</p>
<p>The total appears at the top, for example “15 findings in 8 graphics”. A line below lists all checks, from em dashes and all caps to diagonal connectors and diagonal added lines. For English graphics it says that English writing rules apply. Below that, the findings follow, sorted by level and grouped by graphic. Under each finding, a line names the spot, for example “Action title”, “Data, row 3, column 2” or “Step 2, caption”.</p>
<ul>
<li><b>“Show”</b> switches to the graphic and selects the affected element, or opens the matching tab (“Content”, “Data”, “Steps” or “Graphic”).</li>
<li><b>“Fix”</b> fixes simple cases right away. If there are several fixable findings, “Fix all …” at the top fixes them all at once. Both are one undo step.</li>
<li><b>“To p&amp;c”</b> next to the graphic title copies the findings of this graphic, together with its content, to the clipboard as a brief. The brief is in the graphics language. You import the response as usual (<a href="#pc">p&amp;c</a>).</li>
</ul>
</div>''') + '''
<h3>The rules</h3>
<p>The check covers title, subtitle, source, footnote, all text fields of the module, text cells of the data table, step titles, captions and additional elements. The writing rules depend on the <a href="#sprache">graphics language</a>.</p>
<div class="tab"><table><thead><tr><th>Rule</th><th>Level</th><th>“Fix”</th><th>For English graphics</th></tr></thead><tbody>
<tr><td>Text does not fit its box</td><td><span class="chip fehler">Error</span></td><td>no</td><td>same</td></tr>
<tr><td>Diagonal connector (only straight or right-angled lines). Modules whose diagonal lines are part of the visualization are exempt: donut, cycle, radial tree, balance sheet structure, fishbone, Wardley map and risk migration.</td><td><span class="chip fehler">Error</span></td><td>no</td><td>same</td></tr>
<tr><td>Diagonal added line or arrow (line and arrow from the insert bar)</td><td><span class="chip warnung">Warning</span></td><td>yes: aligns it horizontally or vertically along its longer side</td><td>same</td></tr>
<tr><td>Em dash (—) in the text</td><td><span class="chip fehler">Error</span></td><td>yes: a comma in sentences, a middle dot in short texts; a dash on its own becomes “entfällt”</td><td>a dash on its own becomes “n/a”</td></tr>
<tr><td>No action title</td><td><span class="chip fehler">Error</span></td><td>no</td><td>same</td></tr>
<tr><td>Building the graphic failed</td><td><span class="chip fehler">Error</span></td><td>no</td><td>same</td></tr>
<tr><td>Title reads like a topic heading (fewer than five words)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>no finding if the title contains a verb (“Costs fall”)</td></tr>
<tr><td>Data chart without a source or tag</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>All caps: a word with four or more capital letters that is not a known abbreviation</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>financial abbreviations such as EBITDA, CAGR, CAPEX, IFRS are also allowed</td></tr>
<tr><td>Percent sign without a space (“12%”)</td><td><span class="chip warnung">Warning</span></td><td>yes</td><td>the reverse: a space before the percent sign (“12 %”) is the finding</td></tr>
<tr><td>English number format suspected (“3.5 %”, “1,234.5”)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>the reverse: German number format suspected (“3,5 %”, “1.234,5”, “3 Mio.”); fixable where it is unambiguous</td></tr>
<tr><td>German quotation marks „…“ in English text</td><td><span class="chip warnung">Warning</span></td><td>yes</td><td>English graphics only</td></tr>
<tr><td>Sample text of the template is still in the graphic</td><td><span class="chip warnung">Warning</span>, <span class="chip hinweis">Note</span> with the tag “Sample values”</td><td>no</td><td>same</td></tr>
<tr><td>Messages from the module, such as a highlighted category that does not appear in the data (the highlight is ignored)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>Connection refers to an ID that does not exist (the connection is not drawn)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>Tile in the situation report does not point to a graphic in the project</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>Contrast below 4.5:1 (text on a surface)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>Text smaller than 10 pt (20 px at 1920 width)</td><td><span class="chip warnung">Warning</span></td><td>no</td><td>same</td></tr>
<tr><td>Hyphen used as a minus sign (“-3” instead of “−3”)</td><td><span class="chip hinweis">Note</span></td><td>yes</td><td>same</td></tr>
<tr><td>Spaced hyphen used as a dash (“A - B”)</td><td><span class="chip hinweis">Note</span></td><td>yes: comma</td><td>same</td></tr>
<tr><td>Steps without a caption</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>same</td></tr>
<tr><td>More than 14 steps in one graphic</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>same</td></tr>
<tr><td>No custom alt text</td><td><span class="chip hinweis">Note</span></td><td>yes: adopts the automatic text as your own</td><td>same</td></tr>
<tr><td>Labels in situation report tiles scaled down or shortened</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>same</td></tr>
<tr><td>Every word in the title or subtitle is capitalized (title case)</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>English graphics only</td></tr>
<tr><td>Title longer than 110 characters</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>English graphics only</td></tr>
<tr><td>Caption longer than 200 characters (at most three lines in video)</td><td><span class="chip hinweis">Note</span></td><td>no</td><td>English graphics only</td></tr>
</tbody></table></div>
<p>The title rules apply when the graphic has the frame “With title, subtitle and source” in the “Graphic” tab; situation reports are exempt. You choose the tag (“Sample values”, “Assumption”, “Proposal”, “Own assessment”) in the “Content” tab.</p>
<h3>Your own abbreviations</h3>
<p>The all-caps rule already knows many technical abbreviations (such as GDPR, CISO, OWASP, SIEM). Add more in the <a href="#projekt">project settings</a> under “Additional abbreviations for the check”, separated by spaces or commas, for example “MINT UNESCO”. They apply to this project only. The help text below the field reminds you of the rule: the check reports words with four or more capital letters as all caps, and it never reports words with up to three capital letters.</p>
''')

# ------------------------------------------------------------------ praesentieren
kap('praesentieren', 'The presentation and the scroll version show your graphics without the editing interface', bild('44-praesentation', 'Presentation mode', cap='Presentation mode with the playback bar at the bottom') + '''
<h3>Present</h3>
<p>“Present” in the header bar or <kbd>F5</kbd> starts the presentation with the currently selected graphic. In the studio, the browser switches to full screen. Every click and every key moves one step forward. At the end of a graphic the next one follows; going back from the first step takes you to the end of the previous graphic.</p>
<div class="tab"><table><thead><tr><th>Control</th><th>Effect</th></tr></thead><tbody>
<tr><td><kbd>→</kbd>, <kbd>Page Down</kbd>, <kbd>Space</kbd>, <kbd>Enter</kbd> or a click next to the graphic</td><td>next step</td></tr>
<tr><td><kbd>←</kbd>, <kbd>Page Up</kbd>, <kbd>Backspace</kbd></td><td>previous step</td></tr>
<tr><td><kbd>Home</kbd>, <kbd>End</kbd></td><td>first graphic, end of the last graphic</td></tr>
<tr><td><kbd>P</kbd></td><td>play and pause</td></tr>
<tr><td><kbd>Esc</kbd></td><td>end the presentation</td></tr>
</tbody></table></div>
<p>Clicks on the graphic itself stay free for tooltips, the legend and interaction. The playback bar at the bottom contains:</p>
<ul>
<li>“Back”, “Play” (“Pause” during playback) and “Next”;</li>
<li>the counter for graphic and step, for example “4 / 10 · Step 2 / 7”;</li>
<li>the <b>“Captions”</b> switch: it shows the caption of the current step below the graphic and is on at the start;</li>
<li><b>“Full screen”</b> turns full screen on and off;</li>
<li>“Exit” returns to the studio.</li>
</ul>
<h3>Scroll version</h3>
''' + bild('45-lesefassung', 'Scroll version', cap='Scroll version: steps and captions on the left, on the right the graphic that follows along as you scroll') + '''
<p>“Scroll version” on the right of the bar above the stage shows all graphics in the project one below the other. Title, subtitle, steps and captions are on the left. On the right, the graphic stays in place and jumps to the step that is currently in the middle of the window as you scroll. “Close” or <kbd>Esc</kbd> ends the scroll version.</p>
<p>The scroll version suits recipients who prefer reading to clicking. It works best when every step has a caption; the <a href="#pruefung">check</a> reports missing ones. To let recipients open an HTML export directly as a scroll version, choose the option “Scroll version (advances as you scroll)” under “Start” in the export (<a href="#export">exports</a>).</p>
''')

# ------------------------------------------------------------------ projekt
kap('projekt', 'Settings, versions and saving keep your work safe', bild('56-mehr-menu', 'More options menu', cap='The “More options” menu at the top right') + '''
<p>The icon with the three dots at the far right of the header bar opens the “More options” menu.</p>
<div class="tab"><table><thead><tr><th>Entry</th><th>Effect</th></tr></thead><tbody>
<tr><td><b>“Project templates …”</b></td><td>Create related graphics from one or more templates, as a new project or in addition (<a href="#anlegen">creating graphics</a>).</td></tr>
<tr><td><b>“Edit multiple graphics …”</b></td><td>Source, format, animation, and find and replace for several graphics in one step (<a href="#liste">graphics list</a>).</td></tr>
<tr><td><b>“Project settings”</b></td><td>Title, classification, design, graphics language and abbreviations (see below).</td></tr>
<tr><td><b>“Versions”</b></td><td>Save, compare and restore named snapshots (see below).</td></tr>
<tr><td><b>“Export project as JSON”</b></td><td>The whole project as a JSON file, to share, archive or use as a basis for p&amp;c.</td></tr>
<tr><td><b>“Load project or graphic from JSON”</b></td><td>Reads a JSON file. For a project, the “Load project” dialog asks: “Add graphics” appends the graphics, “Replace project” swaps project and graphics; saved versions stay. The studio opens a JSON file that is not a project as a response in the <a href="#pc">p&amp;c</a> dialog.</td></tr>
<tr><td><b>“Import from another studio file”</b></td><td>Reads the project from another §NAME§ file, even from an older version or a recipient export (see below).</td></tr>
<tr><td><b>“Merge a version …”</b></td><td>Merges a second file of the same presentation with the open one (<a href="#gemeinsam">working together</a>).</td></tr>
<tr><td><b>“Save as …”</b></td><td>Creates a new file of the same presentation (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>). Both can be merged again later.</td></tr>
<tr><td><b>“Save as separate presentation …”</b></td><td>Turns a template into something of your own that is no longer merged with it.</td></tr>
<tr><td><b>“Save clean copy …”</b></td><td>Copy for sharing without removed items and earlier values (<a href="#gemeinsam">working together</a>).</td></tr>
<tr><td><b>“Turn off automatic backup”</b></td><td>Ends the backup in this browser and deletes existing backups. The entry then reads “Turn on automatic backup”.</td></tr>
<tr><td><b>“Create sample catalog”</b></td><td>Appends all modules with sample content to the project (291 graphics, all modules except the situation report). You can take it back with “Undo”.</td></tr>
<tr><td><b>“Quick guide”</b></td><td>How it works and keyboard shortcuts at a glance (<a href="#tasten">keyboard shortcuts</a>).</td></tr>
<tr><td><b>“Storyline …”</b></td><td>Plan of the slide deck: key message, audience and, for each slide, a statement with role, evidence and visualization. The status shows which slides are already done (see below).</td></tr>
<tr><td><b>“AI connection …”</b></td><td>Work with your own AI application: setup of the local MCP server, access for browser agents and calling a tool as text.</td></tr>
</tbody></table></div>
<h3>Storyline</h3>
''' + bild('57-storyline', 'Storyline dialog', breite=900, cap='The “Storyline” dialog: key message, statement for each slide and implementation status') + '''
<p>The storyline is the plan of the slide deck. An AI application creates it through the AI connection and builds it slide by slide; in the dialog you see and change the plan. “Create from the titles of the graphics” creates it from the existing project. Read one after another, the titles should tell the whole story; the list “Titles of the graphics in their order” shows this at a glance.</p>
<h3>Project settings</h3>
''' + bild('54-einstellungen', 'Project settings dialog', breite=700, cap='The “Project settings” dialog') + '''
<div class="tab"><table><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>
<tr><td><b>“Title”</b></td><td>Project title. It also appears in the input field of the header bar and is suggested as the file name.</td></tr>
<tr><td><b>“Author”</b></td><td>Name for the documents.</td></tr>
<tr><td><b>“Classification”</b></td><td>“public”, “internal”, “confidential” or “strictly confidential”.</td></tr>
<tr><td><b>“Design”</b></td><td>Standard designs and, under “Custom designs”, your own designs (<a href="#gestaltung">design</a>).</td></tr>
<tr><td><b>“Graphics language”</b></td><td>“Deutsch” or “English”: number format, labels and unchanged sample texts; your own texts stay (<a href="#sprache">languages</a>).</td></tr>
<tr><td><b>“Show classification in the footer of every graphic”</b></td><td>Switch for the note at the bottom of every graphic.</td></tr>
<tr><td><b>“Additional abbreviations for the check”</b></td><td>Words in capital letters that the <a href="#pruefung">check</a> should not report as all caps, separated by spaces or commas, for example “MINT UNESCO”. The help text explains that the check reports words with four or more capital letters.</td></tr>
</tbody></table></div>
<p>“Apply” sets all changes together. This is one undo step, even if the graphics language changes.</p>
<h3>Versions</h3>
''' + bild('55-versionen', 'Versions dialog', breite=900, cap='The “Versions” dialog with saved snapshots') + '''
<ul>
<li>Enter a name (for example “review with the business unit”) and choose “Save snapshot” or press <kbd>Enter</kbd>. Without a name, the snapshot is called “Snapshot 1”, “Snapshot 2” and so on. Each snapshot shows the time and the number of graphics. The time appears in the interface language, for example “28.11.2026, 15:43” or “Nov 28, 2026, 3:43 PM”.</li>
<li><b>“Compare”</b> lists the differences from the current project: new, removed and changed graphics. For changed graphics it names the spots the same way the check does, each spot once and at most eight, for example “Action title; Data, row 1, column 2; Step 1, caption”.</li>
<li><b>“Restore”</b> replaces graphics and project details with the snapshot, including design and graphics language. The saved snapshots stay; the message offers “Undo”.</li>
<li><b>“Delete”</b> removes a snapshot without asking. The message “Snapshot ‘…’ deleted” offers “Undo” and brings it back, even with the dialog open; while the message is showing, <kbd>Ctrl</kbd>+<kbd>Z</kbd> works there too.</li>
<li>The snapshots are stored in the file and saved with it. They are not included in recipient exports.</li>
</ul>
<h3>How saving works</h3>
<p>“Save” (<kbd>Ctrl</kbd>+<kbd>S</kbd>) writes the program and the current state together into one HTML file of just over 4 MB plus your content. The studio suggests the project title as the file name.</p>
<div class="tab"><table><thead><tr><th>Browser</th><th>Behavior</th></tr></thead><tbody>
<tr><td><b>Chrome, Edge</b></td><td>If you opened the file with a double-click, click “Choose file” the first time you save, choose the same file and allow writing. After that, “Save” writes there without asking until you close or reload the window. Before every write, the studio reads the file and merges changes by others with yours. The message reads “Saved: …”.</td></tr>
<tr><td><b>Firefox, Safari</b></td><td>The studio downloads the file (“Saved as download: …”). Open this file from now on.</td></tr>
</tbody></table></div>
<ul>
<li>The colored dot next to the project title shows unsaved changes. If you close with unsaved changes, the browser asks first.</li>
<li>“Save as …” always asks for a new location in Chrome and Edge; in other browsers it downloads a file.</li>
</ul>
<div class="box warn"><b>Important:</b> Rely on the saved file. The automatic backup exists only in this browser on this device and helps after a crash or if you close the window by mistake. Save a snapshot under “Versions” before larger changes.</div>
<h3>Undo and redo</h3>
<ul>
<li><kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes, <kbd>Ctrl</kbd>+<kbd>Y</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> redoes. The same commands are available as arrow icons in the header bar.</li>
<li>The studio remembers up to 100 steps. Fast typing in the same field counts as one step.</li>
<li>Many messages, for example after you delete a graphic, offer “Undo” directly.</li>
<li>In an open dialog, <kbd>Ctrl</kbd>+<kbd>Z</kbd> outside input fields works only while a message with “Undo” is showing, for example after you remove a building block or delete a snapshot. It then triggers that message’s “Undo”.</li>
<li>In input fields, <kbd>Ctrl</kbd>+<kbd>Z</kbd> applies to the text in the field.</li>
<li>The history lasts until you close. The studio file still contains earlier values so that it can be merged; for sharing, there is the clean copy (<a href="#gemeinsam">working together</a>).</li>
</ul>
<h3>Switch from an older version</h3>
<ol class="schritte">
<li>Open the new <code>§DATEI§</code>.</li>
<li>In the “More options” menu, choose “Import from another studio file” and open your previous file. The dialog shows the file name, the version it was created with, the project title, and the number of graphics and saved snapshots. For a recipient export, it points out that only the graphics it contains are imported.</li>
<li><b>“Replace project”</b> imports the project with graphics, settings, designs, building blocks and versions. <b>“Add graphics”</b> appends only the graphics to the current project and brings them into its language. You can take back either with “Undo”.</li>
<li>Save. The old file stays unchanged and can serve as a backup.</li>
</ol>
<p>Older files have German as their graphics language. If you want to continue them in English, switch the <a href="#sprache">graphics language</a> afterwards.</p>
''')
