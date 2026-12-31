import { Alert, App, Button, Flex, Input, Space, Typography } from 'antd'
import { CopyOutlined } from '@ant-design/icons'
import type { Share } from './api'
import { ROLE_COPY } from './roles'
import { invitationUrl } from './routes'

interface InviteLinkAlertProps {
  token: string
  share: Share
}

export function InviteLinkAlert({ token, share }: InviteLinkAlertProps) {
  const { message } = App.useApp()
  const link = invitationUrl(token)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      message.success('邀请链接已复制')
    } catch {
      message.warning('请选中下方链接手动复制')
    }
  }

  return (
    <Alert
      type="info"
      title={
        <>
          「{share.label}」的{ROLE_COPY[share.role].label}邀请
        </>
      }
      description={
        <Flex vertical gap="small">
          <Space.Compact block>
            <Input
              aria-label="邀请链接"
              readOnly
              value={link}
              onFocus={event => event.target.select()}
            />
            <Button icon={<CopyOutlined aria-hidden="true" />} onClick={copyLink}>
              复制邀请链接
            </Button>
          </Space.Compact>
          <Typography.Text type="secondary">
            关闭面板或生成新邀请后无法再次查看这条链接。请私下发送。
          </Typography.Text>
        </Flex>
      }
    />
  )
}
