import { defineResource } from '../engine/core';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  city: string;
  tags: string[];
  totalSpent: number;
  ordersCount: number;
  active: boolean;
  avatar: string;
  createdAt: string;
  notes: string;
}

export const customers = defineResource({
  name: 'customers',
  label: 'Customers',
  singular: 'Customer',
  icon: 'users',
  group: 'Sales',
  titleField: 'name',
  fields: [
    { key: 'id', label: 'ID', type: 'number', readOnly: true, hideInShow: true },
    { key: 'avatar', label: 'Image', type: 'image' },
    { key: 'name', label: 'Full name', type: 'text', required: true, maxLength: 80 },
    { key: 'email', label: 'Email', type: 'email', required: true },
    { key: 'phone', label: 'Phone', type: 'text', placeholder: '+20 100 000 0000' },
    { key: 'company', label: 'Company', type: 'text' },
    {
      key: 'country',
      label: 'Country',
      type: 'select',
      options: [
        { value: 'EG', label: 'Egypt' },
        { value: 'AE', label: 'United Arab Emirates' },
        { value: 'SA', label: 'Saudi Arabia' },
        { value: 'US', label: 'United States' },
        { value: 'GB', label: 'United Kingdom' },
        { value: 'DE', label: 'Germany' },
      ],
    },
    { key: 'city', label: 'City', type: 'text' },
    { key: 'tags', label: 'Tags', type: 'tags' },
    { key: 'totalSpent', label: 'Total spent', type: 'money', readOnly: true },
    { key: 'ordersCount', label: 'Orders count', type: 'number', readOnly: true },
    { key: 'active', label: 'Active', type: 'boolean', defaultValue: true },
    { key: 'createdAt', label: 'Joined on', type: 'date', readOnly: true },
    { key: 'notes', label: 'Notes', type: 'textarea', hideInShow: false },
  ],
  list: {
    columns: [
      { field: 'name', sortable: true, link: true },
      { field: 'email', sortable: true },
      { field: 'company', sortable: true, hidden: true },
      { field: 'country', sortable: true },
      { field: 'tags' },
      { field: 'ordersCount', sortable: true },
      { field: 'totalSpent', sortable: true },
      { field: 'active', sortable: true, align: 'center' },
      { field: 'createdAt', sortable: true, hidden: true },
    ],
    filters: [
      { field: 'country', kind: 'select' },
      { field: 'active', kind: 'boolean' },
      { field: 'totalSpent', kind: 'numberRange' },
      { field: 'createdAt', kind: 'dateRange' },
    ],
    search: ['name', 'email', 'company', 'city'],
    defaultSort: { field: 'totalSpent', order: 'desc' },
  },
  permissions: { delete: ['admin'], create: ['admin', 'editor'], edit: ['admin', 'editor'] },
});
