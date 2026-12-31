import { useState } from 'react'
import { Button, Drawer, Tooltip, Typography, theme } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { useSession } from '../auth/session'

interface GuideSection {
  title: string
  text: string
}

function guideSections(owner: boolean): GuideSection[] {
  const manage = owner
    ? '在项目管理页新建项目，点击项目名称查看详情。项目名称不能重复，最多 100 个字符。'
    : '打开所有者发给你的邀请链接，登录并接受邀请后，就可以访问共享项目。'

  const sharing = owner
    ? '在项目详情中点击「分享项目」，为每位朋友单独生成邀请链接。你可以随时调整权限或撤销邀请。普通项目链接不会授予访问权限。'
    : '只读权限可以查看项目，可编辑权限还允许重命名。只有项目所有者能分享和删除项目。'

  const modify = owner
    ? '修改时会核对版本，若其他人已经更改了项目，请先查看最新内容。删除后无法恢复。'
    : '修改时会核对版本，若其他人已经更改了项目，请先查看最新内容。'

  return [
    { title: '管理项目', text: manage },
    { title: '共享与权限', text: sharing },
    { title: '查找项目', text: '项目按 ID 从小到大排列。搜索只筛选当前页的名称或 ID，翻页后可以继续查找。' },
    {
      title: '星标与最近访问',
      text: '点击星形图标收藏项目。最近访问保留最近打开的 10 个项目。两项记录只保存在当前浏览器，清除网站数据会移除记录。',
    },
    { title: '修改与删除', text: modify },
  ]
}

export function GuideDrawer() {
  const { token } = theme.useToken()
  const { owner } = useSession()
  const [open, setOpen] = useState(false)
  const sections = guideSections(owner)

  return (
    <>
      <Tooltip title="使用指南">
        <Button
          type="text"
          style={{ color: token.colorTextLightSolid }}
          aria-label="使用指南"
          icon={<QuestionCircleOutlined />}
          onClick={() => setOpen(true)}
        />
      </Tooltip>
      <Drawer open={open} title="使用指南" onClose={() => setOpen(false)}>
        {sections.map(section => (
          <div key={section.title}>
            <Typography.Title level={5}>{section.title}</Typography.Title>
            <Typography.Paragraph>{section.text}</Typography.Paragraph>
          </div>
        ))}
      </Drawer>
    </>
  )
}
