import React from 'react'
import { assets } from '../assets/assets'

const Footer = () => {
  return (
    <div>
      <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10 mt-40 text-sm'>

        <div>
            <h2 style={{fontSize: '30px'}}>ThreadCart</h2>
            <br />
            <p className='w-full md:w-2/3 text-gray-600'>
                Discover thoughtfully selected fashion essentials at ThreadCart. We bring you quality, comfort, and style for every occasion.
            </p>
        </div>

        <div>
            <p className='text-xl font-medium mb-5'>COMPANY</p>
            <ul className='flex flex-col gap-1 text-gray-600'>
                <li><a href="/about" className="hover:text-gray-900">About Us</a></li>
                <li><a href="/contact" className="hover:text-gray-900">Contact</a></li>
            </ul>
        </div>

        <div>
            <p className='text-xl font-medium mb-5'>GET IN TOUCH</p>
            <ul className='flex flex-col gap-1 text-gray-600'>
                <li>
                    <a
                        href="https://www.linkedin.com/in/pragati06/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-gray-900"
                    >
                        LinkedIn
                    </a>
                </li>
                <li>
                    <a
                        href="https://github.com/pragat1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-gray-900"
                    >
                        GitHub
                    </a>
                </li>
               
            </ul>
        </div>

      </div>

        <div>
            <hr />
            <p className='py-5 text-sm text-center'> Copyright 2026@ ThreadCart.com - All Rights Reserved.</p>
        </div>

    </div>
  )
}

export default Footer
