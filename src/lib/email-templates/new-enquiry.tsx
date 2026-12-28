import React from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  buyerName?: string
  listingName?: string
  locality?: string
  city?: string
  message?: string
  buyerPhone?: string
  buyerEmail?: string
  phoneReveal?: boolean
  url?: string
}

const Email = ({
  name,
  buyerName,
  listingName,
  locality,
  city,
  message,
  buyerPhone,
  buyerEmail,
  phoneReveal,
  url,
}: Props) => {
  const place = [locality, city].filter(Boolean).join(', ')

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>
        {buyerName ? `New enquiry from ${buyerName}` : 'A new enquiry arrived for your property'}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brandBar}>
            <Text style={brandMark}>Indian Landlord</Text>
            <Text style={brandSub}>New enquiry for your listing</Text>
          </Section>

          <Heading style={heading}>
            {name ? `Hi ${name}, you have a new enquiry` : 'You have a new enquiry'}
          </Heading>
          <Text style={body}>
            {phoneReveal
              ? 'A seeker asked to see your phone number on one of your published listings.'
              : 'A seeker sent a message about one of your published listings.'}
          </Text>

          <Section style={card}>
            <Heading as="h2" style={cardTitle}>
              {listingName ?? 'Your property'}
            </Heading>
            {place ? <Text style={cardMeta}>{place}</Text> : null}
          </Section>

          <Section style={quote}>
            <Text style={quoteLabel}>From {buyerName ?? 'a seeker'}</Text>
            <Text style={quoteBody}>{message || 'No message was included.'}</Text>
          </Section>

          {buyerPhone || buyerEmail ? (
            <Section style={contact}>
              {buyerPhone ? <Text style={contactLine}>Phone: {buyerPhone}</Text> : null}
              {buyerEmail ? <Text style={contactLine}>Email: {buyerEmail}</Text> : null}
            </Section>
          ) : null}

          {url ? (
            <Button href={url} style={button}>
              Open my enquiries
            </Button>
          ) : null}

          <Text style={note}>
            Reply from your enquiry inbox. Never share ownership documents or accept a deposit
            before the seeker inspects the property.
          </Text>

          <Hr style={hr} />
          <Text style={footer}>
            This notice is sent to the account that published the listing. You can turn app emails
            off from the link at the bottom of any message.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    data['listingName']
      ? `New enquiry for ${data['listingName']}`
      : 'A new enquiry arrived for your property',
  displayName: 'New enquiry',
  previewData: {
    name: 'Ramesh',
    buyerName: 'Ananya',
    listingName: 'A light-filled home in Whitefield',
    locality: 'Whitefield',
    city: 'Bangalore',
    message: 'I would like to arrange a property visit this weekend.',
    buyerPhone: '+91 98765 43210',
    buyerEmail: 'ananya@example.com',
    phoneReveal: false,
    url: 'https://www.indianlandlord.com/inbox',
  },
} satisfies TemplateEntry

const main = {
  backgroundColor: '#ffffff',
  fontFamily: 'Arial, Helvetica, sans-serif',
  padding: '24px 0',
}

const container = {
  maxWidth: '560px',
  margin: '0 auto',
  padding: '0 20px',
}

const brandBar = {
  background: 'linear-gradient(135deg, #006d45 0%, #008b5b 60%, #ac62ff 100%)',
  borderRadius: '14px',
  padding: '18px 22px',
}

const brandMark = {
  color: '#ffffff',
  fontSize: '18px',
  fontWeight: '700',
  margin: '0',
}

const brandSub = {
  color: '#ddf0e3',
  fontSize: '13px',
  margin: '4px 0 0',
}

const heading = {
  fontSize: '22px',
  lineHeight: '1.3',
  color: '#1a2820',
  margin: '26px 0 10px',
}

const body = {
  fontSize: '15px',
  lineHeight: '1.6',
  color: '#3a4a40',
  margin: '0 0 18px',
}

const card = {
  border: '1px solid #ddf0e3',
  borderRadius: '14px',
  padding: '16px 20px',
  backgroundColor: '#f7fbf8',
}

const cardTitle = {
  fontSize: '17px',
  color: '#1a2820',
  margin: '0 0 4px',
}

const cardMeta = {
  fontSize: '14px',
  color: '#5a6b60',
  margin: '0',
}

const quote = {
  borderLeft: '4px solid #633aaa',
  padding: '4px 0 4px 16px',
  margin: '20px 0',
}

const quoteLabel = {
  fontSize: '13px',
  fontWeight: '700',
  color: '#633aaa',
  margin: '0 0 6px',
}

const quoteBody = {
  fontSize: '15px',
  lineHeight: '1.6',
  color: '#1a2820',
  margin: '0',
}

const contact = {
  border: '1px solid #e6efe8',
  borderRadius: '12px',
  padding: '14px 18px',
  margin: '0 0 6px',
}

const contactLine = {
  fontSize: '14px',
  color: '#1a2820',
  margin: '4px 0',
}

const button = {
  backgroundColor: '#006d45',
  borderRadius: '10px',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: '700',
  padding: '13px 22px',
  textDecoration: 'none',
  display: 'inline-block',
  margin: '22px 0',
}

const note = {
  fontSize: '13px',
  lineHeight: '1.6',
  color: '#6b7c70',
  margin: '18px 0 0',
}

const hr = {
  border: 'none',
  borderTop: '1px solid #e6efe8',
  margin: '22px 0 14px',
}

const footer = {
  fontSize: '12px',
  lineHeight: '1.6',
  color: '#8a9a8e',
  margin: '0',
}
