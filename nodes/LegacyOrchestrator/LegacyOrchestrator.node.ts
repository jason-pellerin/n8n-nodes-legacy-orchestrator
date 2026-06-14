import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

export class LegacyOrchestrator implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Legacy Orchestrator',
		name: 'legacyOrchestrator',
		icon: 'file:legacyOrchestrator.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Self-healing AI web scraper for enterprise portals, legacy systems, and protected sites',
		defaults: {
			name: 'Legacy Orchestrator',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'apifyApi',
				required: true,
			},
		],
		properties: [
			// Operation
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Extract Data',
						value: 'extract',
						description: 'Extract data from a web portal using natural language',
						action: 'Extract data using AI navigation',
					},
					{
						name: 'Navigate & Execute',
						value: 'navigate',
						description: 'Navigate through multi-step workflows',
						action: 'Navigate and execute tasks',
					},
					{
						name: 'Get Run Status',
						value: 'getStatus',
						description: 'Check the status of an orchestration run',
						action: 'Get run status',
					},
					{
						name: 'Get Results',
						value: 'getResults',
						description: 'Retrieve results from a completed run',
						action: 'Get extraction results',
					},
				],
				default: 'extract',
			},

			// ==========================================
			// EXTRACT / NAVIGATE OPERATIONS
			// ==========================================
			{
				displayName: 'Target URL',
				name: 'connectionUrl',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				description: 'The URL of the portal or page to interact with',
				placeholder: 'https://portal.company.com/login',
			},
			{
				displayName: 'Task Description',
				name: 'task',
				type: 'string',
				typeOptions: {
					rows: 3,
				},
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				description: 'Natural language description of what to extract or do',
				placeholder: 'Extract the top 5 products with their prices and ratings',
			},
			{
				displayName: 'System Type',
				name: 'systemType',
				type: 'options',
				options: [
					{
						name: 'Web Portal',
						value: 'web_portal',
						description: 'Standard web applications and dashboards',
					},
					{
						name: 'SSH Terminal',
						value: 'terminal_ssh',
						description: 'SSH terminal sessions',
					},
					{
						name: 'Telnet Terminal',
						value: 'terminal_telnet',
						description: 'Telnet/3270 mainframe connections',
					},
					{
						name: 'VNC Desktop',
						value: 'vnc',
						description: 'VNC remote desktop automation',
					},
				],
				default: 'web_portal',
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				description: 'The type of system to connect to',
			},

			// ==========================================
			// AI PLANNING OPTIONS
			// ==========================================
			{
				displayName: 'Planning Webhook URL',
				name: 'planningWebhook',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				description: 'Your n8n webhook URL for AI planning (enables GPT-4o navigation)',
				placeholder: 'https://your-n8n.com/webhook/legacy-planner',
			},
			{
				displayName: 'Additional Options',
				name: 'additionalOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				options: [
					{
						displayName: 'Max Steps',
						name: 'maxSteps',
						type: 'number',
						default: 10,
						description: 'Maximum navigation steps before stopping',
						typeOptions: {
							minValue: 1,
							maxValue: 50,
						},
					},
					{
						displayName: 'Timeout (seconds)',
						name: 'timeout',
						type: 'number',
						default: 120,
						description: 'Maximum time for the entire operation',
						typeOptions: {
							minValue: 30,
							maxValue: 600,
						},
					},
					{
						displayName: 'Stealth Level',
						name: 'stealthLevel',
						type: 'options',
						options: [
							{ name: '1 - Basic', value: 1, description: 'Fast, for simple sites' },
							{ name: '2 - Standard', value: 2, description: 'Good for most sites' },
							{ name: '3 - Elite', value: 3, description: 'Heavy anti-bot protection' },
						],
						default: 2,
						description: 'Anti-bot protection bypass level',
					},
					{
						displayName: 'Enable Vision Fallback',
						name: 'enableVisionFallback',
						type: 'boolean',
						default: true,
						description: 'Whether to use computer vision when selectors fail (self-healing)',
					},
					{
						displayName: 'Capture Screenshots',
						name: 'captureScreenshots',
						type: 'boolean',
						default: false,
						description: 'Whether to save screenshots for debugging',
					},
					{
						displayName: 'Debug Mode',
						name: 'debugMode',
						type: 'boolean',
						default: false,
						description: 'Whether to enable verbose logging',
					},
					{
						displayName: 'Connection Port',
						name: 'connectionPort',
						type: 'number',
						default: 0,
						description: 'Port for terminal connections (SSH/Telnet)',
					},
					{
						displayName: 'Use Apify Proxy',
						name: 'useApifyProxy',
						type: 'boolean',
						default: false,
						description: 'Whether to use Apify residential proxies',
					},
				],
			},
			{
				displayName: 'Wait for Completion',
				name: 'waitForCompletion',
				type: 'boolean',
				default: true,
				displayOptions: {
					show: {
						operation: ['extract', 'navigate'],
					},
				},
				description: 'Whether to wait for the extraction to complete',
			},

			// ==========================================
			// GET STATUS / GET RESULTS
			// ==========================================
			{
				displayName: 'Run ID',
				name: 'runId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['getStatus', 'getResults'],
					},
				},
				description: 'The ID of the orchestration run',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const operation = this.getNodeParameter('operation', 0) as string;
		const credentials = await this.getCredentials('apifyApi');

		const baseUrl = 'https://api.apify.com/v2';
		const actorId = 'ai_solutionist~legacy-orchestrator';

		for (let i = 0; i < items.length; i++) {
			try {
				if (operation === 'extract' || operation === 'navigate') {
					const connectionUrl = this.getNodeParameter('connectionUrl', i) as string;
					const task = this.getNodeParameter('task', i) as string;
					const systemType = this.getNodeParameter('systemType', i) as string;
					const planningWebhook = this.getNodeParameter('planningWebhook', i) as string;
					const waitForCompletion = this.getNodeParameter('waitForCompletion', i) as boolean;
					const additionalOptions = this.getNodeParameter('additionalOptions', i) as {
						maxSteps?: number;
						timeout?: number;
						stealthLevel?: number;
						enableVisionFallback?: boolean;
						captureScreenshots?: boolean;
						debugMode?: boolean;
						connectionPort?: number;
						useApifyProxy?: boolean;
					};

					// Build input payload
					const input: Record<string, unknown> = {
						systemType,
						connectionUrl,
						task,
						maxSteps: additionalOptions.maxSteps || 10,
						timeout: additionalOptions.timeout || 120,
						stealthLevel: additionalOptions.stealthLevel || 2,
						enableVisionFallback: additionalOptions.enableVisionFallback !== false,
						captureScreenshots: additionalOptions.captureScreenshots || false,
						debugMode: additionalOptions.debugMode || false,
						proxyConfiguration: {
							useApifyProxy: additionalOptions.useApifyProxy || false,
						},
					};

					// Add planning webhook if provided
					if (planningWebhook) {
						input.planningWebhook = planningWebhook;
					}

					// Add connection port for terminal systems
					if (additionalOptions.connectionPort && additionalOptions.connectionPort > 0) {
						input.connectionPort = additionalOptions.connectionPort;
					}

					// Start the actor run
					const startResponse = await this.helpers.httpRequest({
						method: 'POST',
						url: `${baseUrl}/acts/${actorId}/runs`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
							'Content-Type': 'application/json',
						},
						body: input,
						json: true,
					});

					const runId = startResponse.data.id;
					const datasetId = startResponse.data.defaultDatasetId;

					if (!waitForCompletion) {
						returnData.push({
							json: {
								success: true,
								status: 'RUNNING',
								runId,
								datasetId,
								message: 'Orchestration started. Use "Get Run Status" to check progress.',
							},
						});
						continue;
					}

					// Poll for completion
					const timeout = (additionalOptions.timeout || 120) * 1000;
					const startTime = Date.now();
					let status = 'RUNNING';

					while (status === 'RUNNING' && Date.now() - startTime < timeout) {
						await new Promise((resolve) => setTimeout(resolve, 3000));

						const statusResponse = await this.helpers.httpRequest({
							method: 'GET',
							url: `${baseUrl}/actor-runs/${runId}`,
							headers: {
								Authorization: `Bearer ${credentials.apiToken}`,
							},
							json: true,
						});

						status = statusResponse.data.status;
					}

					if (status !== 'SUCCEEDED') {
						throw new NodeOperationError(
							this.getNode(),
							`Orchestration failed with status: ${status}`,
							{ itemIndex: i }
						);
					}

					// Fetch results
					const resultsResponse = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/datasets/${datasetId}/items`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					const results = Array.isArray(resultsResponse) ? resultsResponse : [resultsResponse];
					const result = results[0] || {};

					returnData.push({
						json: {
							success: result.status === 'success' || result.status === 'completed',
							status: result.status,
							sessionId: result.sessionId,
							systemType: result.systemType,
							extractedData: result.extractedData,
							stepsExecuted: result.stepsExecuted,
							totalTimeMs: result.totalTimeMs,
							actionHistory: result.actionHistory,
							errors: result.errors,
							_runId: runId,
							_datasetId: datasetId,
						},
					});
				} else if (operation === 'getStatus') {
					const runId = this.getNodeParameter('runId', i) as string;

					const response = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					returnData.push({
						json: {
							runId,
							status: response.data.status,
							startedAt: response.data.startedAt,
							finishedAt: response.data.finishedAt,
							datasetId: response.data.defaultDatasetId,
							isFinished: ['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(response.data.status),
						},
					});
				} else if (operation === 'getResults') {
					const runId = this.getNodeParameter('runId', i) as string;

					// First get the dataset ID
					const runResponse = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					const datasetId = runResponse.data.defaultDatasetId;

					// Fetch results
					const resultsResponse = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/datasets/${datasetId}/items`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					const results = Array.isArray(resultsResponse) ? resultsResponse : [resultsResponse];

					for (const result of results) {
						returnData.push({
							json: {
								...result,
								_runId: runId,
								_datasetId: datasetId,
							},
						});
					}
				}
			} catch (error) {
				if (this.continueOnFail()) {
					const errorMessage = error instanceof Error ? error.message : String(error);
					returnData.push({
						json: {
							error: errorMessage,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
