export default function Help() {
  return (
    <div className="page narrow">
      <div className="page-head"><div><h1>Help</h1><p className="muted">How to get the most out of ArchFlow Studio.</p></div></div>
      <section className="card md">
        <h3>Designing</h3>
        <ol>
          <li>Create a diagram (<b>New diagram</b>) and pick Data Flow, Control Flow, Architecture or Mind Map, or start from a template.</li>
          <li>Drag elements from the left palette onto the grid (or click them). Use the search box to find e.g. “aDSO”, “Replication Flow”, “Bedrock”.</li>
          <li>Connect elements by dragging from one of the small dots on an element's edge to another element.</li>
          <li>Click any element <i>or arrow</i> to edit its properties in the right-hand pane: label, description, platform-specific properties, custom properties and style.</li>
          <li>Click empty canvas to edit diagram properties and the grid (size 5–100 px, dots / lines / crosses, snap on/off).</li>
          <li>Use <b>Containers</b> to draw boundaries (landscapes, cloud accounts, BTP subaccounts). Moving a container moves what is inside it.</li>
          <li>Mind maps: select a topic and press <kbd>Tab</kbd> or the <b>+</b> button to add a child.</li>
        </ol>
        <h3>Saving — local only</h3>
        <p><kbd>Ctrl</kbd>+<kbd>S</kbd> saves the diagram as a <code>.archflow.json</code> file on your PC. In Chrome / Edge you pick a folder once and later saves update the same file; recent files can be reopened from the Dashboard. In other browsers each save downloads a copy. Nothing is uploaded to a server.</p>
        <h3>Documentation & AI</h3>
        <p>Click <b>Document</b> in the designer. “Structured document” builds a complete design document offline from your elements, properties and arrows. “Generate with AI” writes narrative documentation. Save as Markdown, HTML, or print to PDF — or attach it to the diagram file.</p>
        <p>The AI assistant (bottom-right bubble) is available on every page and can include the open diagram as context.</p>
        <h3>Keyboard shortcuts</h3>
        <table className="data-table">
          <tbody>
            <tr><td><kbd>Ctrl</kbd>+<kbd>S</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd></td><td>Save / Save as</td></tr>
            <tr><td><kbd>Ctrl</kbd>+<kbd>O</kbd></td><td>Open from PC</td></tr>
            <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd></td><td>Undo / Redo</td></tr>
            <tr><td><kbd>Ctrl</kbd>+<kbd>D</kbd></td><td>Duplicate selection</td></tr>
            <tr><td><kbd>Delete</kbd></td><td>Delete selection</td></tr>
            <tr><td><kbd>Shift</kbd> + drag</td><td>Box-select several elements</td></tr>
            <tr><td>Double-click element</td><td>Edit its label</td></tr>
          </tbody>
        </table>
        <h3>Configuring the AI provider (administrator)</h3>
        <p>In <code>server/.env</code> set <code>AI_PROVIDER</code> to <code>anthropic</code>, <code>openai</code> or <code>ollama</code> and fill in the matching key / URL, then restart the server. With <code>ollama</code> the model runs on your own machine.</p>
      </section>
    </div>
  );
}
