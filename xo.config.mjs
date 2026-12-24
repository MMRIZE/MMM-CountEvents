const xoConfig = [
	{
		files: ['package.json'],
		rules: {
			'package-json/prefer-files-field': 'off',
			'package-json/require-engines': 'off',
			'package-json/prefer-type-module': 'off',
			'package-json/prefer-exports': 'off',
			'package-json/no-install-scripts': 'off',
			'package-json/valid-fields': 'off',
		},
	},
	{
		languageOptions: {
			globals: {
				document: 'readonly',
				Log: 'readonly',
				Module: 'readonly',
				config: 'readonly',
			},
		},
		rules: {
			'@stylistic/max-statements-per-line': 'off',
			complexity: 'off',
			'import-x/no-unassigned-import': 'off',
			'unicorn/filename-case': 'off',
			'unicorn/no-for-each': 'off',
			'unicorn/no-global-object-property-assignment': 'off',
			'unicorn/prefer-module': 'off',
			'unicorn/prefer-ternary': 'off',
		},
	},
];

export default xoConfig;
