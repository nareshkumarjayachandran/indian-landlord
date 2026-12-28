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
  listingName?: string
  locality?: string
  city?: string
  price?: string
  purpose?: string
  type?: string
  beds?: string
  area?: string
  url?: string
}

const Email = ({ name, listingName, locality, city, price, purpose, type, beds, area, url }: Props) => {
  const place = [locality, city].filter(Boolean).join(', ')
  const details = [
    purpose,
    type,
    beds ? `${beds} bedrooms` : null,
    area ? `${area} sq.ft` : null,
  ].filter(Boolean).join(' · ')

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>
        {listingName ? `New match: ${listingName}` : 'A new property matches your saved search'}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brandBar}>
            <Text style={brandMark}>Indian Landlord</Text>
            <Text style={brandSub}>Your property alert box</Text>
          </Section>

          <Heading style={heading}>
            {name ? `Hi ${name}, a new home matches your search` : 'A new home matches your search'}
          </Heading>
          <Text style={body}>
            A property you would likely want to see was just published. It fits the search you
            saved in your alert box.
          </Text>

          <Section style={card}>
            <Heading as="h2" style={cardTitle}>
              {listingName ?? 'A new property'}
            </Heading>
            {place ? <Text style={cardMeta}>{place}</Text> : null}
            {price ? <Text style={cardPrice}>{price}</Text> : null}
            {details ? <Text style={cardMeta}>{details}</Text> : null}
          </Section>

          {url ? (
            <Button href={url} style={button}>
              View this property
            </Button>
          ) : null}

          <Text style={note}>
            Listings are owner-supplied and unverified. Inspect the property in person and check
            ownership documents before paying any deposit.
          </Text>

          <Hr style={hr} />
          <Text style={footer}>
            You receive this because a published property matched the search you saved. Pause
            alerts any time from your property alert box.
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
      ? `New match for your search: ${data['listingName']}`
      : 'A new property matches your saved search',
  displayName: 'Property alert',
  previewData: {
    name: 'Ananya',
    listingName: 'A light-filled home in Whitefield',
    locality: 'Whitefield',
    city: 'Bangalore',
    price: '₹82,00,000',
    purpose: 'Buy',
    type: 'Apartment',
    beds: '2',
    area: '1,150',
    url: 'https://www.indianlandlord.com/property/00000000-0000-0000-0000-000000000000',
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
  background: 'linear-gradient(135deg, #633aaa 0%, #ac62ff 55%, #008b5b 100%)',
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
  color: '#f1e6ff',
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
  padding: '18px 20px',
  backgroundColor: '#f7fbf8',
}

const cardTitle = {
  fontSize: '17px',
  color: '#1a2820',
  margin: '0 0 6px',
}

const cardMeta = {
  fontSize: '14px',
  color: '#5a6b60',
  margin: '2px 0',
}

const cardPrice = {
  fontSize: '20px',
  fontWeight: '700',
  color: '#006d45',
  margin: '10px 0',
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
