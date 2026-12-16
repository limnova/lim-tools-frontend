import { useState } from 'react'
import { Button, Space } from 'antd'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

export default function App() {
  const [count, setCount] = useState(0)

  return (
    <main>
      <div className="hero">
        <img src={heroImg} width="170" height="179" alt="" />
        <img className="react" src={reactLogo} alt="" />
        <img className="vite" src={viteLogo} alt="" />
      </div>
      <h1>react-demo</h1>
      <nav aria-label="官方文档">
        <a href="https://cn.vite.dev/">Vite</a>
        <span>+</span>
        <a href="https://zh-hans.react.dev/">React</a>
        <span>+</span>
        <a href="https://ant.design/docs/react/introduce-cn/">Ant Design</a>
      </nav>
      <Space size="middle">
        <Button type="primary" size="large" onClick={() => setCount((n) => n + 1)}>
          已点击 {count} 次
        </Button>
        <Button size="large" disabled={count === 0} onClick={() => setCount(0)}>
          重置
        </Button>
      </Space>
    </main>
  )
}
