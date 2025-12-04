'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

const traceExporter = new OTLPTraceExporter();
const metricExporter = new OTLPMetricExporter();

const metricReader = new PeriodicExportingMetricReader({
  exporter: metricExporter,
  exportIntervalMillis: 60000,
});

const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]:
    process.env.OTEL_SERVICE_NAME || 'observability-demo-service',
});

const sdk = new NodeSDK({
  resource,
  traceExporter,
  metricReader,
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
console.log('OpenTelemetry SDK started');

process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => {
      console.log('OpenTelemetry SDK shut down');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error shutting down OTel SDK', err);
      process.exit(1);
    });
});














// // Basic OpenTelemetry Node SDK bootstrap

// const { NodeSDK } = require("@opentelemetry/sdk-node");
// const { Resource } = require("@opentelemetry/resources");
// const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
// const { OTLPMetricExporter } = require("@opentelemetry/exporter-metrics-otlp-http");
// const { getNodeAutoInstrumentations } = require("@opentelemetry/auto-instrumentations-node");
// const { SemanticResourceAttributes } = require("@opentelemetry/semantic-conventions");

// const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "http://otel-collector:4318";

// const traceExporter = new OTLPTraceExporter({
//   url: `${otlpEndpoint}/v1/traces`,
// });

// const metricExporter = new OTLPMetricExporter({
//   url: `${otlpEndpoint}/v1/metrics`,
// });

// const sdk = new NodeSDK({
//   resource: new Resource({
//     [SemanticResourceAttributes.SERVICE_NAME]:
//       process.env.OTEL_SERVICE_NAME || "observability-demo-service",
//   }),
//   traceExporter,
//   metricExporter,
//   instrumentations: [getNodeAutoInstrumentations()],
// });

// // Use async/await so it works whether start() returns a Promise or not
// (async () => {
//   try {
//     await sdk.start(); // if start() returns void, await just resolves immediately
//     console.log("OpenTelemetry SDK started");
//   } catch (error) {
//     console.error("Error starting OpenTelemetry SDK", error);
//   }

//   process.on("SIGTERM", async () => {
//     try {
//       await sdk.shutdown();
//       console.log("OpenTelemetry SDK shutdown");
//     } catch (error) {
//       console.log("Error shutting down OpenTelemetry SDK", error);
//     } finally {
//       process.exit(0);
//     }
//   });
// })();













// // // Basic OpenTelemetry Node SDK bootstrap

// // const { NodeSDK } = require("@opentelemetry/sdk-node");
// // const { Resource } = require("@opentelemetry/resources");
// // const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
// // const { OTLPMetricExporter } = require("@opentelemetry/exporter-metrics-otlp-http");
// // const { getNodeAutoInstrumentations } = require("@opentelemetry/auto-instrumentations-node");
// // const { SemanticResourceAttributes } = require("@opentelemetry/semantic-conventions");

// // const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "http://otel-collector:4318";

// // const traceExporter = new OTLPTraceExporter({
// //   url: `${otlpEndpoint}/v1/traces`
// // });

// // const metricExporter = new OTLPMetricExporter({
// //   url: `${otlpEndpoint}/v1/metrics`
// // });

// // const sdk = new NodeSDK({
// //   resource: new Resource({
// //     [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || "observability-demo-service"
// //   }),
// //   traceExporter,
// //   metricExporter,
// //   instrumentations: [getNodeAutoInstrumentations()]
// // });

// // sdk.start()
// //   .then(() => {
// //     console.log("OpenTelemetry SDK started");
// //   })
// //   .catch((error) => {
// //     console.error("Error starting OpenTelemetry SDK", error);
// //   });

// // process.on("SIGTERM", () => {
// //   sdk
// //     .shutdown()
// //     .then(() => console.log("OpenTelemetry SDK shutdown"))
// //     .catch((error) => console.log("Error shutting down OpenTelemetry SDK", error))
// //     .finally(() => process.exit(0));
// // });
