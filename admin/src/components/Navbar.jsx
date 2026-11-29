import React from 'react'
const Navbar = ({setToken}) => {
  return (
    <div className='flex items-center py-2 px-[4%] justify-between'>
      <div>
        <p className='text-2xl font-bold text-gray-800'>ThreadCart</p>
        <p className='text-xs text-pink-500 tracking-wide'>ADMIN PANEL</p>
      </div>
      <button onClick={()=>setToken("")} className='bg-gray-600 text-white px-5 py-2 sm:px-7 sm:py-2 rounded-full text-xs sm:text-sm'>Logout</button>
    </div>
  )
}

export default Navbar
