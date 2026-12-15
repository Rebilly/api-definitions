const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');

const rules = require('./description-forms');

// Runs one rule on one node, the way the Redocly linter calls a visitor, and returns the messages.
const run = (ruleId, nodeType, node, {pointer = '#/', key = ''} = {}) => {
    const messages = [];
    const ctx = {
        key,
        location: {pointer, child: (name) => ({pointer: `${pointer}/${name}`})},
        report: ({message}) => messages.push(message),
    };
    rules[ruleId]()[nodeType](node, ctx);

    return messages;
};

const property = (name) => ({pointer: `#/properties/${name}`, key: name});

const cases = [
    {
        rule: 'description-boolean',
        nodeType: 'Schema',
        fails: [{type: 'boolean', description: 'Specifies whether the order is paid.'}, property('isPaid')],
        passes: [{type: 'boolean', description: 'Specifies if the order is paid.'}, property('isPaid')],
        form: /"Specifies if "/,
    },
    {
        rule: 'description-timestamp',
        nodeType: 'Schema',
        fails: [{type: 'string', format: 'date-time', description: 'Time of creation.'}, property('createdTime')],
        passes: [{type: 'string', format: 'date-time', description: 'Date and time when the order is created.'}, property('createdTime')],
        form: /"Date and time when " or "Date and time of ".*"Date and time from which "/,
    },
    {
        rule: 'description-operation-verb',
        nodeType: 'Operation',
        fails: [{description: 'Retrieve an order with a specified ID.'}, {pointer: '#/get', key: 'get'}],
        passes: [{description: 'Retrieves an order with a specified ID.'}, {pointer: '#/get', key: 'get'}],
        form: /"Retrieves"/,
    },
    {
        rule: 'description-query-parameter-verb',
        nodeType: 'Parameter',
        fails: [{in: 'query', name: 'status', description: 'Filters the orders by status.'}],
        passes: [{in: 'query', name: 'status', description: 'Filter by the status of the order.'}],
        form: /"Filter by "/,
    },
    {
        rule: 'description-path-id',
        nodeType: 'Parameter',
        fails: [{in: 'path', name: 'orderId', description: 'Order identifier.'}],
        passes: [{in: 'path', name: 'orderId', description: 'ID of the order.'}],
        form: /"ID of "/,
    },
    {
        rule: 'description-array-of',
        nodeType: 'Schema',
        fails: [{type: 'array', description: 'Array of invoice IDs.'}],
        passes: [{type: 'array', description: 'List of invoice IDs.'}],
        form: /"List of "/,
    },
];

for (const {rule, nodeType, fails, passes, form} of cases) {
    test(`${rule} reports the failing description and states the form to write`, () => {
        const messages = run(rule, nodeType, ...fails);
        assert.equal(messages.length, 1);
        assert.match(messages[0], form);
    });

    test(`${rule} passes the passing description`, () => {
        assert.deepEqual(run(rule, nodeType, ...passes), []);
    });
}

test('every rule has a case', () => {
    assert.deepEqual(Object.keys(rules).sort(), cases.map(({rule}) => rule).sort());
});

test('a description that only marks a deprecated field or points to the default is not checked', () => {
    assert.deepEqual(run('description-boolean', 'Schema', {type: 'boolean', description: 'Deprecated. Use `isActive`.'}, property('isOld')), []);
    assert.deepEqual(run('description-boolean', 'Schema', {type: 'boolean', description: 'Default value.'}, property('isOld')), []);
});

test('a nullable boolean is checked', () => {
    assert.equal(run('description-boolean', 'Schema', {type: ['boolean', 'null'], description: 'Paid state.'}, property('isPaid')).length, 1);
});

test('a date-time property named as a date is not checked', () => {
    assert.deepEqual(run('description-timestamp', 'Schema', {type: 'string', format: 'date-time', description: 'Due date of the order.'}, property('dueDate')), []);
});

test('a date-time schema at the root of a file is not checked, and a property with the same description is', () => {
    const schema = {type: 'string', format: 'date-time', description: 'Read-only timestamp in ISO 8601 date-time format.'};
    assert.deepEqual(run('description-timestamp', 'Schema', schema), []);
    assert.equal(run('description-timestamp', 'Schema', schema, property('occurredTime')).length, 1);
});

test('only an array is checked for "Array of" and "Collection of"', () => {
    assert.deepEqual(run('description-array-of', 'Schema', {type: 'object', description: 'Collection of game events.'}), []);
    assert.deepEqual(run('description-array-of', 'Schema', {allOf: [], description: 'Collection of timeline messages.'}), []);
    assert.equal(run('description-array-of', 'Schema', {type: 'array', description: 'Collection of game events.'}).length, 1);
    assert.equal(run('description-array-of', 'Schema', {type: ['array', 'null'], description: 'Array of invoice IDs.'}).length, 1);
});

test('a first word that ends in "s" and is not a verb in the third person is reported', () => {
    const operation = {pointer: '#/post', key: 'post'};
    for (const word of ['Process', 'Access', 'Address', 'Bypass', 'Dismiss', 'Status', 'This']) {
        assert.equal(run('description-operation-verb', 'Operation', {description: `${word} a transaction with a specified ID.`}, operation).length, 1, word);
    }
    for (const word of ['Processes', 'Accesses', 'Issues', 'Focuses', 'Cancels']) {
        assert.deepEqual(run('description-operation-verb', 'Operation', {description: `${word} a transaction with a specified ID.`}, operation), [], word);
    }
});

test('a path parameter that is not an ID, and a path item, are not checked', () => {
    assert.deepEqual(run('description-path-id', 'Parameter', {in: 'path', name: 'slug', description: 'Slug of the portal.'}), []);
    assert.deepEqual(run('description-operation-verb', 'Operation', {description: 'Retrieve an order.'}, {pointer: '#/x-op', key: 'x-op'}), []);
});

test('the copy of the rules in team-docs matches', () => {
    const block = (file) => /\/\/ BEGIN shared description rules[\s\S]*\/\/ END shared description rules/.exec(fs.readFileSync(file, 'utf8'))[0];
    assert.equal(block(path.join(__dirname, '../../../../team-docs/plugins/custom-rules.js')), block(path.join(__dirname, 'description-forms.js')));
});
