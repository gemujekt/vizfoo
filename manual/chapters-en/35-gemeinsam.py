# Part of the user guide: working together (merging files)
# expects: kap(), bild(); the generator replaces the placeholder §NAME§

kap('gemeinsam', 'Several people work on one presentation with files', '''
<p>When several people work on the same presentation, the studio merges their changes: when saving to a shared folder and when merging a second file. If two entries contradict each other, both are kept.</p>

<h3>With files: saving merges</h3>
<p>In Chrome and Edge, the studio reads the file again before every save. If someone else has saved in the meantime, it merges both states. That way the work of both people is kept.</p>
<ol class="schritte">
<li><b>Open the file.</b> Everyone opens the same studio file from the shared folder with a double-click.</li>
<li><b>Choose the file once per window.</b> The first time you save, the studio asks where the file is stored. Click “Choose file”, choose the same file and allow writing. After that, you save without being asked.</li>
<li><b>Read what was added.</b> The message tells you, for example “Saved. Taken over from the file: 3 changes, 1 new slide.” “View” shows the slides, and “Take back” undoes the merge in one step.</li>
<li><b>Stay up to date in between.</b> Once you have saved in this window, the studio looks at the file every few seconds. If “The file has changed.” appears, bring the changes in with “Merge”.</li>
</ol>
<p>Firefox and Safari save as a download. Merge the files there as described in the next section.</p>

<h3>Merge a version</h3>
<p>If you have a second file of the same presentation, for example from an email or a conflict copy from the shared folder, drag it into the open studio. You can also choose it in the “More options” menu with “Merge a version …”. This works in every browser.</p>
<ul>
<li>You first see what changes, what is added and what is removed. Only “Merge” takes it over, and one undo step takes everything back.</li>
<li>You merge edited recipient versions and files from version 2.8.1 or earlier in the same way. They lack the shared history: slides that differ are then kept alongside as a second version, and what is missing there is not treated as deleted.</li>
<li>If the file belongs to a different presentation, the studio says so and offers to take over individual content.</li>
</ul>

<h3>Two versions: you decide when it suits you</h3>
''' + bild('58-zwei-fassungen', 'Two versions dialog', cap='The “Two versions” dialog: both entries appear side by side as finished slides') + '''
<p>If two people have changed the same text or the same number, both entries are kept. A small sign on the slide and at the input field points to it. Click it to see both versions as finished slides.</p>
<ul>
<li>“Keep this one” leaves the current version in place, “Use the other one” puts in the other.</li>
<li>“Keep both as slides” places both versions one after the other.</li>
<li>“Decide later” closes the dialog. Both versions stay in the file.</li>
</ul>
<p>For settings such as color, position or pace, one of the two values applies, without a second version.</p>

<h3>Bring back what was removed</h3>
<p>Removed slides are listed on the left below the list under “Removed”, also after saving. “Bring back” restores a slide together with everything someone has changed on it in the meantime. The trash can icon removes it from the file permanently. Save afterwards. Copies of the file and saved versions may still contain the content.</p>

<h3>When you share: what the file contains</h3>
<p>So that files can be merged, the studio file also remembers what was there before. That is why there is a clean copy for sharing.</p>
<div class="tab"><table><thead><tr><th>File</th><th>Removed items, second versions, earlier values</th><th>Notes, storyline, own building blocks, versions</th></tr></thead><tbody>
<tr><td><b>Studio file</b> (“Save”, “Save as …”)</td><td>included</td><td>included</td></tr>
<tr><td><b>Clean copy</b> (“Save clean copy …”)</td><td>not included</td><td>your choice; the default is to leave them out</td></tr>
<tr><td><b>Recipient version</b> (interactive HTML)</td><td>not included</td><td>not included</td></tr>
</tbody></table></div>
<ul>
<li>After saving, the studio tells you if the file still contains open versions or removed items, and offers the clean copy.</li>
<li>If someone edits the clean copy, you merge it later. For this, also save your own file after you have created the copy.</li>
<li>“Save as separate presentation …” turns a template into something of your own. This file is no longer merged with the original.</li>
</ul>
''')
