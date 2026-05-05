function ThinkingBubble({ steps = [], activeStep = 0 }) {
  return (
    <div className="max-w-2xl rounded-2xl border border-edge bg-panelSoft/90 px-4 py-3">
      <p className="mb-3 text-sm font-medium text-slate-200">Thinking...</p>
      <div className="space-y-2">
        {steps.map((step, index) => {
          const isActive = index <= activeStep;
          return (
            <p
              key={step}
              className={`text-sm transition ${
                isActive ? "text-slate-100" : "text-slate-500"
              }`}
            >
              <span
                className={`mr-2 inline-block h-2 w-2 rounded-full ${
                  isActive ? "animate-pulseSoft bg-accent" : "bg-slate-600"
                }`}
              />
              {step}
            </p>
          );
        })}
      </div>
    </div>
  );
}

export default ThinkingBubble;
