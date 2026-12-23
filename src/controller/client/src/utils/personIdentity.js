export async function assignIdentity(client, user, option, choices) {
  if (typeof user.id !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(user.id) ||
      ['.', '..'].includes(user.id) || user.businessIdentity || !option ||
      !choices.some(i => i.code === option)) throw Error('人员或身份无效')
  const {data} = await client.post('/policy/admin/users/' + encodeURIComponent(user.id) +
    '/business-identity', {businessIdentity: option})
  if (data?.code !== 200 || data.success === false) throw Error('分配未确认')
}
