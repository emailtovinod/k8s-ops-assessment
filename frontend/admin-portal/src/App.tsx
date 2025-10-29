import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <h1 className="text-3xl font-bold text-indigo-600 mb-4">
          K8s Maturity Assessment
        </h1>
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          Admin Portal
        </h2>
        <p className="text-gray-600 mb-6">
          Administrator Interface - Under Development
        </p>
        <div className="space-y-4">
          <button
            onClick={() => setCount((count) => count + 1)}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700 transition"
          >
            Count is {count}
          </button>
          <div className="text-sm text-gray-500">
            <p>✅ Frontend build successful</p>
            <p>✅ React 18 + TypeScript</p>
            <p>✅ Tailwind CSS enabled</p>
            <p>⏳ Admin features in progress</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
