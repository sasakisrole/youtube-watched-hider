'use strict';

const assert = require('node:assert/strict');
const vm = require('node:vm');

function element(tag, namespace) {
  return {
    tag, namespace, attributes: {}, dataset: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = value; },
    appendChild(node) { this.children.push(node); },
    replaceChildren(...nodes) { this.text = ''; this.children = nodes; },
    get textContent() { return this.text + this.children.map(node => node.textContent).join(''); },
    set textContent(value) { this.text = value; this.children = []; },
    text: '',
  };
}

function renderHarness(source) {
  const scope = {
    document: {
      createElement: element,
      createElementNS: (namespace, tag) => element(tag, namespace),
      createTextNode: textContent => ({ textContent }),
    },
  };
  const functions = ['styleActionButton', 'createActionButtonIcon', 'setActionButtonLabel'];
  vm.runInNewContext(functions.map(name => {
    const match = source.match(new RegExp(`  function ${name}\\([^]*?\\n  }`));
    assert.ok(match, `${name} exists`);
    return match[0];
  }).join('\n'), scope);
  return scope;
}

function prepareButton(button) {
  button.dataset ||= {};
  button.classList ||= { add(name) { button.className += ' ' + name; } };
  button.replaceChildren ||= function (...nodes) {
    this.textContent = nodes.map(node => node.textContent).join('');
  };
  return button;
}

function install(scope, source) {
  const { styleActionButton, setActionButtonLabel } = renderHarness(source);
  scope.styleActionButton = (button, ...args) => styleActionButton(prepareButton(button), ...args);
  scope.setActionButtonLabel = (button, ...args) => setActionButtonLabel(prepareButton(button), ...args);
}

module.exports = { element, renderHarness, prepareButton, install };
