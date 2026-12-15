import { Image as ImageIcon, Paperclip, Send } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface SupportChatAttachment {
  type: 'ORDER' | 'IMAGE';
  title: string;
  subtitle?: string;
}

export interface SupportChatMessage {
  id: string;
  sender: 'USER' | 'AGENT';
  text: string;
  timestamp: string;
  attachment?: SupportChatAttachment;
}

export interface InAppSupportChatProps {
  messages: SupportChatMessage[];
  agentName?: string;
  onSendMessage: (text: string) => void;
  onAttachOrder?: () => void;
  onAttachImage?: () => void;
}

/**
 * In-app customer support chat UI with two-way message bubbles,
 * order/screenshot attachment cards, and KeyboardAvoidingView composer.
 */
export function InAppSupportChat({
  messages,
  agentName = 'Chuyên viên CSKH',
  onSendMessage,
  onAttachOrder,
  onAttachImage,
}: InAppSupportChatProps) {
  const tokens = useSemanticTokens();
  const [draft, setDraft] = useState('');

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[
        styles.container,
        {
          backgroundColor: tokens.bgPrimary,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      {/* Chat Header */}
      <HStack
        style={[
          styles.header,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <VStack className="flex-1">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {agentName}
          </Text>
          <Text
            style={[typeScale.micro, { color: tokens.textMuted }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Hỗ trợ giao dịch & tra soát lệnh trực tuyến
          </Text>
        </VStack>

        <Badge
          style={{
            backgroundColor: tokens.brandSoft,
            borderRadius: radius.full,
            paddingHorizontal: 10,
            paddingVertical: 3,
          }}
        >
          <BadgeText
            style={[
              typeScale.micro,
              { color: tokens.brand, fontWeight: '700', textTransform: 'none' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Trực tuyến
          </BadgeText>
        </Badge>
      </HStack>

      {/* Message Feed */}
      <ScrollView
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'USER';
          return (
            <VStack
              key={msg.id}
              style={[
                styles.msgWrap,
                isUser ? styles.msgRight : styles.msgLeft,
              ]}
            >
              <Box
                style={[
                  styles.bubble,
                  {
                    backgroundColor: isUser ? tokens.brand : tokens.bgSurface,
                    borderColor: isUser ? tokens.brand : tokens.borderSubtle,
                  },
                ]}
              >
                {msg.attachment ? (
                  <Card
                    style={[
                      styles.attachmentCard,
                      {
                        backgroundColor: isUser
                          ? 'rgba(255,255,255,0.16)'
                          : tokens.bgElevated,
                        borderColor: isUser
                          ? 'rgba(255,255,255,0.28)'
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: isUser ? '#FFFFFF' : tokens.textPrimary,
                          fontWeight: '800',
                        },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {msg.attachment.title}
                    </Text>
                    {msg.attachment.subtitle ? (
                      <Text
                        style={[
                          typeScale.micro,
                          {
                            color: isUser
                              ? 'rgba(255,255,255,0.85)'
                              : tokens.textSecondary,
                          },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        {msg.attachment.subtitle}
                      </Text>
                    ) : null}
                  </Card>
                ) : null}

                <Text
                  style={[
                    typeScale.bodySmall,
                    { color: isUser ? '#FFFFFF' : tokens.textPrimary },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {msg.text}
                </Text>
              </Box>

              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {msg.timestamp}
              </Text>
            </VStack>
          );
        })}
      </ScrollView>

      {/* Composer */}
      <HStack
        style={[
          styles.composer,
          {
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
          },
        ]}
      >
        {onAttachOrder ? (
          <Pressable
            onPress={onAttachOrder}
            style={styles.iconBtn}
            accessibilityLabel="Đính kèm mã lệnh"
          >
            <Paperclip size={18} color={tokens.textSecondary} />
          </Pressable>
        ) : null}

        {onAttachImage ? (
          <Pressable
            onPress={onAttachImage}
            style={styles.iconBtn}
            accessibilityLabel="Đính kèm ảnh chụp"
          >
            <ImageIcon size={18} color={tokens.textSecondary} />
          </Pressable>
        ) : null}

        <Input
          style={[
            styles.inputWrap,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <InputField
            value={draft}
            onChangeText={setDraft}
            placeholder="Nhập nội dung cần hỗ trợ..."
            placeholderTextColor={tokens.textMuted}
            onSubmitEditing={handleSend}
            style={[typeScale.input, { color: tokens.textPrimary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          />
        </Input>

        <Pressable
          onPress={handleSend}
          style={[styles.sendBtn, { backgroundColor: tokens.brand }]}
          accessibilityLabel="Gửi tin nhắn"
        >
          <Send size={18} color="#FFFFFF" />
        </Pressable>
      </HStack>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: spacing.sm,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  msgWrap: {
    maxWidth: '82%',
    gap: 3,
  },
  msgLeft: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  msgRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubble: {
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  attachmentCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm,
    gap: 2,
  },
  composer: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  iconBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  sendBtn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
