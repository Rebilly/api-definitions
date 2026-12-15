// Description forms that the schema decides: the node type or a schema keyword says which form applies.
// A configurable rule cannot select these nodes, so they are plugin rules.

// BEGIN shared description rules
// Keep this block the same in website/api-definitions/plugins/rules/description-forms.js
// and team-docs/plugins/custom-rules.js. The test beside the first file compares them.
const STYLE = 'See website/api-definitions/WRITING-STYLE.md.';

const descriptionOf = (node) => (node && typeof node.description === 'string' ? node.description.trim() : '');

// A description that only marks a deprecated field, or only points to the default, has no form to check.
const isExempt = (description) => /^(Deprecated\.|Default value\.$)/.test(description);

const typeOf = (schema) => (Array.isArray(schema.type) ? schema.type.filter((type) => type !== 'null')[0] : schema.type);

// A property named as a date, such as `dueDate`, `date`, or `dateOfBirth`, is described as a date.
const propertyName = (ctx) => {
    const match = /\/properties\/([^/]+)$/.exec(ctx.location.pointer || '');

    return match ? decodeURIComponent(match[1]).replace(/~1/g, '/').replace(/~0/g, '~') : '';
};

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

const descriptionRule = (nodeType, {applies, passes, message}) => () => ({
    [nodeType](node, ctx) {
        const description = descriptionOf(node);
        if (!description || isExempt(description) || !applies(node, ctx) || passes(description)) {
            return;
        }

        ctx.report({message: `${message} ${STYLE}`, location: ctx.location.child('description')});
    },
});

const rules = {
    'description-boolean': descriptionRule('Schema', {
        applies: (schema) => typeOf(schema) === 'boolean',
        passes: (description) => /^Specifies if /.test(description),
        message: 'Start the description of a boolean with "Specifies if ".',
    }),
    // Only a property is checked. A shared type at the root of a file, such as `ServerTimestamp.yaml`, has no one event to name.
    'description-timestamp': descriptionRule('Schema', {
        applies: (schema, ctx) => schema.format === 'date-time' && propertyName(ctx) !== '' && !/(Date|Birth|^date)$/.test(propertyName(ctx)),
        passes: (description) => /^Date and time (when|of|from which|until which|before which|after which|at which) /.test(description),
        message: 'Start the description of a date-time value with "Date and time when " or "Date and time of ". A clause such as "Date and time from which " or "Date and time until which " also passes.',
    }),
    'description-operation-verb': descriptionRule('Operation', {
        applies: (operation, ctx) => HTTP_METHODS.includes(String(ctx.key)),
        // A first word that ends in "ss" or "us", such as "Process" or "Status", and "This" are not verbs in the third person.
        passes: (description) => /^(?![A-Z][a-z]*(?:ss|us) |This )([A-Z][a-z]+(s|es)|Partially [a-z]+s) /.test(description),
        message: 'Start an operation description with a verb in the third person, such as "Retrieves" or "Creates", not with an imperative.',
    }),
    'description-query-parameter-verb': descriptionRule('Parameter', {
        applies: (parameter) => parameter.in === 'query',
        passes: (description) => !/^(Filters|Limits?|Search(es)?|Use|Sorts)\s/.test(description),
        message: 'Write the description of a query parameter as a noun phrase, or start it with "Filter by " or "Sort by ". Do not start it with "Filters", "Limit", "Search", "Use", or "Sorts".',
    }),
    'description-path-id': descriptionRule('Parameter', {
        applies: (parameter) => parameter.in === 'path' && /(^id|Id)$/.test(String(parameter.name)),
        passes: (description) => /^ID of /.test(description),
        message: 'Start the description of an ID in the path with "ID of ".',
    }),
    // Only an array schema is checked. A paginated collection object is correctly described as "Collection of".
    'description-array-of': () => ({
        Schema(node, ctx) {
            const description = descriptionOf(node);
            const isArray = Boolean(node) && [].concat(node.type).includes('array');
            if (!description || !isArray || !/^(Array|Collection) of /.test(description)) {
                return;
            }

            ctx.report({message: `Start the description of an array with "List of ", not "Array of " or "Collection of ". ${STYLE}`, location: ctx.location.child('description')});
        },
    }),
};
// END shared description rules

module.exports = rules;
